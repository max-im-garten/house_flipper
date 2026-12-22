import type { RcNetwork } from './network';
import {
  addSymmetric,
  factorise,
  solveInPlace,
  symmetricMatrix,
  type LdlFactor,
} from './sparseLdl';
import { controlHeaters } from './thermostat';

/** A room heater: thermostat at `sensor`, heat injected into `inject` (weights sum to 1). */
export interface Heater {
  readonly sensor: number;
  readonly inject: readonly { readonly node: number; readonly weight: number }[];
  readonly maxPower_W: number;
  readonly band_K: number;
}

/** Inputs of one time step. */
export interface StepInput {
  /** Boundary temperatures [°C], indexed like `BoundaryLink.boundary`. */
  readonly boundary_C: ArrayLike<number>;
  /** Heat gains per node [W] (solar, internal). */
  readonly gains_W: ArrayLike<number>;
  /** Thermostat setpoint per heater [°C]. */
  readonly setpoint_C: ArrayLike<number>;
  /** Whether each heater may run in this step (night setback "off"). */
  readonly enabled: ArrayLike<boolean>;
}

/** Energy flows of one step [J], for the balance check. */
export interface StepEnergy {
  readonly heating_J: number;
  readonly gains_J: number;
  readonly stored_J: number;
  readonly lost_J: number;
}

/**
 * Implicit (backward) Euler integration of C·dθ/dt = −K·θ + G_b·θ_b + Q:
 *   (C/Δt + K)·θ⁺ = C/Δt·θ + G_b·θ_b + Q.
 * Unconditionally stable for any Δt (Patankar, "Numerical Heat Transfer and Fluid Flow", 1980,
 * §4.3, fully implicit scheme). The matrix is constant, so it is factorised once.
 */
export class Stepper {
  readonly temps_C: Float64Array;
  private readonly factor: LdlFactor;
  private readonly responses: Float64Array[];
  private readonly rhs: Float64Array;

  constructor(
    private readonly net: RcNetwork,
    private readonly heaters: readonly Heater[],
    private readonly dt_s: number,
    initial_C: number | ArrayLike<number>,
  ) {
    const n = net.capacity_J_K.length;
    this.temps_C =
      typeof initial_C === 'number'
        ? new Float64Array(n).fill(initial_C)
        : Float64Array.from(initial_C);
    this.rhs = new Float64Array(n);
    this.factor = factorise(this.systemMatrix(), this.eliminationOrder());
    this.responses = heaters.map((h) => {
      const r = new Float64Array(n);
      for (const { node, weight } of h.inject) r[node] = (r[node] ?? 0) + weight;
      solveInPlace(this.factor, r);
      return r;
    });
  }

  private systemMatrix() {
    const n = this.net.capacity_J_K.length;
    const m = symmetricMatrix(n);
    this.net.capacity_J_K.forEach((c, i) => (m.diagonal[i] = c / this.dt_s));
    for (const { a, b, G_W_K } of this.net.links) {
      m.diagonal[a] = (m.diagonal[a] ?? 0) + G_W_K;
      m.diagonal[b] = (m.diagonal[b] ?? 0) + G_W_K;
      addSymmetric(m, a, b, -G_W_K);
    }
    for (const { node, G_W_K } of this.net.boundaryLinks)
      m.diagonal[node] = (m.diagonal[node] ?? 0) + G_W_K;
    return m;
  }

  /** Chain nodes first, hubs (room air) last: keeps the fill-in small. */
  private eliminationOrder(): Int32Array {
    const n = this.net.capacity_J_K.length;
    const order: number[] = [];
    for (let i = 0; i < n; i++) if (!this.net.hubs.has(i)) order.push(i);
    for (let i = 0; i < n; i++) if (this.net.hubs.has(i)) order.push(i);
    return Int32Array.from(order);
  }

  /** Advances one step; returns the heater outputs [W] and the energy flows of the step. */
  step(input: StepInput): { readonly heating_W: number[]; readonly energy: StepEnergy } {
    const { capacity_J_K, boundaryLinks } = this.net;
    const t = this.temps_C;
    const rhs = this.rhs;
    let gains_W = 0;
    for (let i = 0; i < t.length; i++) {
      const g = input.gains_W[i] ?? 0;
      gains_W += g;
      rhs[i] = ((capacity_J_K[i] ?? 0) / this.dt_s) * (t[i] ?? 0) + g;
    }
    for (const { node, boundary, G_W_K } of boundaryLinks)
      rhs[node] = (rhs[node] ?? 0) + G_W_K * (input.boundary_C[boundary] ?? 0);
    solveInPlace(this.factor, rhs);
    const heating_W = this.control(input, rhs);
    heating_W.forEach((q, h) => {
      const r = this.responses[h];
      if (q === 0 || !r) return;
      for (let i = 0; i < rhs.length; i++) rhs[i] = (rhs[i] ?? 0) + q * (r[i] ?? 0);
    });
    let stored_J = 0;
    for (let i = 0; i < t.length; i++)
      stored_J += (capacity_J_K[i] ?? 0) * ((rhs[i] ?? 0) - (t[i] ?? 0));
    let lost_W = 0;
    for (const { node, boundary, G_W_K } of boundaryLinks)
      lost_W += G_W_K * ((rhs[node] ?? 0) - (input.boundary_C[boundary] ?? 0));
    t.set(rhs);
    const heatingTotal_W = heating_W.reduce((a, b) => a + b, 0);
    return {
      heating_W,
      energy: {
        heating_J: heatingTotal_W * this.dt_s,
        gains_J: gains_W * this.dt_s,
        stored_J,
        lost_J: lost_W * this.dt_s,
      },
    };
  }

  private control(input: StepInput, theta0: Float64Array): number[] {
    if (this.heaters.length === 0) return [];
    return controlHeaters({
      theta0_C: this.heaters.map((h) => theta0[h.sensor] ?? 0),
      s_K_W: this.heaters.map((h) => this.responses.map((r) => r[h.sensor] ?? 0)),
      setpoint_C: this.heaters.map((_, i) => input.setpoint_C[i] ?? 0),
      maxPower_W: this.heaters.map((h, i) => (input.enabled[i] ? h.maxPower_W : 0)),
      band_K: this.heaters.map((h) => h.band_K),
    });
  }
}

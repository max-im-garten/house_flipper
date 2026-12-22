import { solveDense } from './denseSolve';

/**
 * Proportional room thermostat (like a thermostatic radiator valve) solved implicitly with the
 * time step: the heat output depends on the air temperature at the END of the step,
 *   Q = Q_max · (θ_set + band/2 − θ_air) / band, clipped to [0, Q_max],
 * so the valve is fully open at θ_set − band/2 and closed at θ_set + band/2 (DIN EN 215
 * describes the proportional band of thermostatic valves; the centred band is our choice).
 *
 * With θ_air = θ0 + Σ_q s_q·Q_q (superposition of the free-floating step and each heater's
 * unit response), the clipped system is solved by an active-set iteration.
 */
export interface ControlInput {
  /** Free-floating air temperature at the sensor at the end of the step. */
  readonly theta0_C: readonly number[];
  /** s[r][q]: temperature rise at sensor r per watt of heater q [K/W]. */
  readonly s_K_W: readonly (readonly number[])[];
  readonly setpoint_C: readonly number[];
  readonly maxPower_W: readonly number[];
  readonly band_K: readonly number[];
}

type State = 'free' | 'off' | 'full';

function unclipped(c: ControlInput, r: number, q: readonly number[]): number {
  const row = c.s_K_W[r] ?? [];
  const theta = (c.theta0_C[r] ?? 0) + row.reduce((sum, s, j) => sum + s * (q[j] ?? 0), 0);
  const max = c.maxPower_W[r] ?? 0;
  const band = c.band_K[r] ?? 1;
  return (max * ((c.setpoint_C[r] ?? 0) + band / 2 - theta)) / band;
}

function solveFree(c: ControlInput, state: readonly State[], q: number[]): void {
  const free = state.flatMap((s, r) => (s === 'free' ? [r] : []));
  if (free.length === 0) return;
  // Q_r + k_r·Σ_free s_rq·Q_q = k_r·(θ_set + band/2 − θ0 − Σ_fixed s_rq·Q_q), k = Q_max / band
  const a = free.map((r) =>
    free.map((j) => {
      const k = (c.maxPower_W[r] ?? 0) / (c.band_K[r] ?? 1);
      return (r === j ? 1 : 0) + k * (c.s_K_W[r]?.[j] ?? 0);
    }),
  );
  const b = free.map((r) => {
    const k = (c.maxPower_W[r] ?? 0) / (c.band_K[r] ?? 1);
    const fixed = state.reduce(
      (sum, s, j) => (s === 'free' ? sum : sum + (c.s_K_W[r]?.[j] ?? 0) * (q[j] ?? 0)),
      0,
    );
    const band = c.band_K[r] ?? 1;
    return k * ((c.setpoint_C[r] ?? 0) + band / 2 - (c.theta0_C[r] ?? 0) - fixed);
  });
  solveDense(a, b).forEach((v, i) => (q[free[i] ?? 0] = v));
}

/** Heater outputs [W] for one time step. Heaters with Q_max = 0 stay off. */
export function controlHeaters(c: ControlInput): number[] {
  const n = c.maxPower_W.length;
  const state: State[] = c.maxPower_W.map((m) => (m > 0 ? 'free' : 'off'));
  const q = new Array<number>(n).fill(0);
  for (let iteration = 0; iteration < 4 * n + 4; iteration++) {
    solveFree(c, state, q);
    let changed = false;
    for (let r = 0; r < n; r++) {
      const max = c.maxPower_W[r] ?? 0;
      if (max <= 0) continue;
      const want = state[r] === 'free' ? (q[r] ?? 0) : unclipped(c, r, q);
      const next: State = want < 0 ? 'off' : want > max ? 'full' : 'free';
      if (next !== state[r]) {
        state[r] = next;
        changed = true;
      }
      if (next === 'off') q[r] = 0;
      if (next === 'full') q[r] = max;
    }
    if (!changed) break;
  }
  return q;
}

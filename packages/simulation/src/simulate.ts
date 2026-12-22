import {
  buildNetwork,
  BOUNDARY_GROUND,
  BOUNDARY_OUTDOOR,
  unheatedBoundary,
  type BuiltNetwork,
} from './buildNetwork';
import { inSetback, type Scenario } from './scenario';
import type { SimModel } from './simModel';
import { Stepper, type StepEnergy } from './stepper';

export interface SimulationResult {
  readonly hours: number;
  readonly startHour: number;
  readonly roomIds: readonly string[];
  /** Air temperature per room at the end of each hour [°C]. */
  readonly roomTemp_C: readonly Float32Array[];
  /** Mean heating power per room in each hour [W] (0 for rooms without heater). */
  readonly heating_W: readonly Float32Array[];
  readonly outdoor_C: Float32Array;
  /** Element node temperatures (inside → outside) per recorded element: [node][hour]. */
  readonly elementTemps_C: ReadonlyMap<number, readonly Float32Array[]>;
  /** Energy sums over the recorded hours [J]. */
  readonly energy: StepEnergy;
}

export interface SimulateOptions {
  /** Indices into `model.elements` whose node temperatures are recorded hourly. */
  readonly recordElements?: readonly number[];
}

/** Unheated neighbour spaces sit at θ_e + (1 − b_u)·(θ_set − θ_e), b_u = 0.5 as in stage 4. */
const UNHEATED_B_U = 0.5;

/** Per-hour inputs of the stepper, refilled every hour. */
class HourInputs {
  readonly boundary_C: Float64Array;
  readonly gains_W: Float64Array;
  readonly setpoint_C: Float64Array;
  readonly enabled: boolean[];
  private readonly solar: { node: number; aperture: number; az: number; tilt: number }[];

  constructor(
    private readonly model: SimModel,
    private readonly built: BuiltNetwork,
    private readonly scenario: Scenario,
  ) {
    this.boundary_C = new Float64Array(2 + model.rooms.length);
    this.gains_W = new Float64Array(built.network.capacity_J_K.length);
    this.setpoint_C = new Float64Array(built.heaters.length);
    this.enabled = new Array<boolean>(built.heaters.length).fill(true);
    const index = new Map(model.rooms.map((r, i) => [r.id, i]));
    this.solar = model.openings.flatMap((o) => {
      const node = built.roomNodes[index.get(o.roomId) ?? -1];
      return o.solar && node !== undefined
        ? [{ node, aperture: o.solar.aperture_m2, az: o.solar.azimuth_deg, tilt: o.solar.tilt_deg }]
        : [];
    });
  }

  /** Fills the inputs for one hour of the year; returns the outdoor temperature. */
  fill(hourOfYear: number): number {
    const { model, built, scenario } = this;
    const theta_e = scenario.outdoor_C(hourOfYear);
    this.boundary_C[BOUNDARY_OUTDOOR] = theta_e;
    this.boundary_C[BOUNDARY_GROUND] = scenario.ground_C;
    this.gains_W.fill(0);
    model.rooms.forEach((r, i) => {
      this.boundary_C[unheatedBoundary(i)] =
        theta_e + (1 - UNHEATED_B_U) * (r.setpoint_C - theta_e);
      this.addGain(built.roomNodes[i], r.internalGains_W);
    });
    for (const s of this.solar)
      this.addGain(s.node, s.aperture * scenario.irradiance(s.az, s.tilt, hourOfYear));
    const setback = scenario.nightSetback;
    const night = setback !== undefined && inSetback(setback, hourOfYear % 24);
    built.heaters.forEach((_, k) => {
      const reduced = night ? setback.setpoint_C : undefined;
      this.setpoint_C[k] = reduced ?? model.rooms[built.heaterRooms[k] ?? -1]?.setpoint_C ?? 20;
      this.enabled[k] = !night || reduced !== undefined;
    });
    return theta_e;
  }

  private addGain(node: number | undefined, W: number): void {
    if (node !== undefined) this.gains_W[node] = (this.gains_W[node] ?? 0) + W;
  }
}

function setAt(series: Float32Array | undefined, h: number, v: number): void {
  if (series) series[h] = v;
}

/** Runs the transient simulation of a building for a scenario (implicit Euler, hourly output). */
export function simulate(
  model: SimModel,
  scenario: Scenario,
  options: SimulateOptions = {},
): SimulationResult {
  const built = buildNetwork(model);
  const dt_s = 3600 / scenario.stepsPerHour;
  const start_C =
    model.rooms.reduce((s, r) => s + r.setpoint_C, 0) / Math.max(1, model.rooms.length);
  const stepper = new Stepper(built.network, built.heaters, dt_s, start_C);
  const inputs = new HourInputs(model, built, scenario);
  const hours = scenario.hours;
  const result = {
    hours,
    startHour: scenario.startHour,
    roomIds: model.rooms.map((r) => r.id),
    roomTemp_C: model.rooms.map(() => new Float32Array(hours)),
    heating_W: model.rooms.map(() => new Float32Array(hours)),
    outdoor_C: new Float32Array(hours),
    elementTemps_C: new Map(
      (options.recordElements ?? []).map((k) => [
        k,
        (built.elementNodes[k] ?? []).map(() => new Float32Array(hours)),
      ]),
    ),
    energy: { heating_J: 0, gains_J: 0, stored_J: 0, lost_J: 0 },
  };
  for (let h = -scenario.warmupHours; h < hours; h++) {
    const theta_e = inputs.fill((((scenario.startHour + h) % 8760) + 8760) % 8760);
    const hourHeat = new Float64Array(built.heaters.length);
    for (let s = 0; s < scenario.stepsPerHour; s++) {
      const r = stepper.step(inputs);
      r.heating_W.forEach((q, k) => (hourHeat[k] = (hourHeat[k] ?? 0) + q / scenario.stepsPerHour));
      if (h < 0) continue;
      result.energy.heating_J += r.energy.heating_J;
      result.energy.gains_J += r.energy.gains_J;
      result.energy.stored_J += r.energy.stored_J;
      result.energy.lost_J += r.energy.lost_J;
    }
    if (h < 0) continue;
    result.outdoor_C[h] = theta_e;
    built.roomNodes.forEach((node, i) =>
      setAt(result.roomTemp_C[i], h, stepper.temps_C[node] ?? 0),
    );
    hourHeat.forEach((q, k) => setAt(result.heating_W[built.heaterRooms[k] ?? -1], h, q));
    for (const [k, series] of result.elementTemps_C)
      (built.elementNodes[k] ?? []).forEach((node, j) =>
        setAt(series[j], h, stepper.temps_C[node] ?? 0),
      );
  }
  return result;
}

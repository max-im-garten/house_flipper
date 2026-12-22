import { dewPoint_C, saturationPressure_Pa } from '@hf/physics';
import type { SimulationView } from './runScenario';

/** Indoor humidity for the dew-point line: 50 % r. F. (DIN 4108-3:2018 Annex A, Glaser climate). */
export const INDOOR_RH = 0.5;

export interface ProfileData {
  /** Node depth from the inner surface [m] and temperature at the hour [°C]. */
  readonly nodes: readonly { readonly x_m: number; readonly theta_C: number }[];
  /** Lowest and highest node temperatures over the whole run (same order as `nodes`). */
  readonly min_C: readonly number[];
  readonly max_C: readonly number[];
  readonly thickness_m: number;
  readonly inside_C: number;
  readonly outside_C: number;
  readonly dewPoint_C: number;
}

function farTemp(view: SimulationView, far: string, roomIndex: number, hour: number): number {
  const r = view.result;
  const outdoor = r.outdoor_C[hour] ?? 0;
  if (far === 'outdoor') return outdoor;
  if (far === 'ground') return view.ground_C;
  if (far === 'unheated') {
    const set = view.rooms[roomIndex]?.setpoint_C ?? 20;
    return outdoor + 0.5 * (set - outdoor);
  }
  const other = view.rooms.findIndex((x) => x.id === far);
  return r.roomTemp_C[other]?.[hour] ?? outdoor;
}

/** Temperatures through one element at one hour, with the range over the run. */
export function profileData(
  view: SimulationView,
  elementIndex: number,
  hour: number,
): ProfileData | undefined {
  const e = view.elements[elementIndex];
  const series = view.result.elementTemps_C.get(elementIndex);
  if (!e || !series || series.length === 0) return undefined;
  const roomIndex = view.rooms.findIndex((x) => x.id === e.roomId);
  const inside_C = view.result.roomTemp_C[roomIndex]?.[hour] ?? 0;
  return {
    nodes: e.depths_m.map((x_m, j) => ({ x_m, theta_C: series[j]?.[hour] ?? 0 })),
    min_C: series.map((s) => s.reduce((a, b) => Math.min(a, b), Infinity)),
    max_C: series.map((s) => s.reduce((a, b) => Math.max(a, b), -Infinity)),
    thickness_m: e.thickness_m,
    inside_C,
    outside_C: farTemp(view, e.far, roomIndex, hour),
    dewPoint_C: dewPoint_C(INDOOR_RH * saturationPressure_Pa(inside_C)),
  };
}

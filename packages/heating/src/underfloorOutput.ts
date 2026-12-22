import { logMeanTempDiff_K } from './emitterOutput';

/**
 * Underfloor heating output per floor area.
 *
 * - Heating-medium dependence: DIN EN 1264-2:2013 §6.4, q = K_H · Δθ_H with the logarithmic
 *   heating-medium differential Δθ_H (same form as ΔT_ln of EN 442). q is linear in Δθ_H, so a
 *   design value q_des at Δθ_H,des scales as q = q_des · Δθ_H / Δθ_H,des.
 * - Floor-surface limit: base characteristic curve DIN EN 1264-2:2013 §5 (Eq. 1),
 *   q = 8.92 · (θ_F,m − θ_i)^1.1, with the maximum surface temperature θ_F,max = 29 °C in the
 *   occupied zone and 33 °C in bathrooms (DIN EN 1264-2:2013 §4.1 / DIN EN 1264-3 Table 1),
 *   which gives the limit q_G = 8.92 · (29 − 20)^1.1 ≈ 100 W/m² at 20 °C.
 */

/** Maximum mean floor-surface temperature [°C], DIN EN 1264-2:2013 §4.1. */
export const FLOOR_SURFACE_MAX_C = { occupied: 29, bathroom: 33 } as const;

/** Floor-surface limit of the specific output [W/m²], base characteristic DIN EN 1264-2 Eq. (1). */
export function floorOutputLimit_W_m2(maxSurface_C: number, room_C: number): number {
  const dT = maxSurface_C - room_C;
  return dT <= 0 ? 0 : 8.92 * Math.pow(dT, 1.1);
}

export interface UnderfloorInput {
  readonly area_m2: number;
  /** Specific output at the rated flow/return temperatures and 20 °C room temperature. */
  readonly specificOutput_W_m2: number;
  readonly ratedFlow_C: number;
  readonly ratedReturn_C: number;
}

/** Underfloor output [W] at operating temperatures, capped at the floor-surface limit. */
export function underfloorOutput_W(
  u: UnderfloorInput,
  flow_C: number,
  return_C: number,
  room_C: number,
  maxSurface_C: number = FLOOR_SURFACE_MAX_C.occupied,
): number {
  const dT_des = logMeanTempDiff_K(u.ratedFlow_C, u.ratedReturn_C, 20);
  if (dT_des <= 0) return 0;
  const q = (u.specificOutput_W_m2 * logMeanTempDiff_K(flow_C, return_C, room_C)) / dT_des;
  return u.area_m2 * Math.min(q, floorOutputLimit_W_m2(maxSurface_C, room_C));
}

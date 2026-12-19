import type { BuildingZone } from './heatBalanceTypes';

/** Volumetric heat capacity of air ρ_L·c_p,L = 0.34 Wh/(m³K). DIN V 4108-6:2003 Eq. (D.3). */
export const AIR_HEAT_CAPACITY_Wh_m3K = 0.34;

/** Net air volume V = 0.76·V_e for buildings up to 3 full storeys. DIN V 4108-6:2003 Tabelle D.3. */
export const NET_AIR_VOLUME_FACTOR = 0.76;

/**
 * Default air change rate n [1/h] for the monthly balance. DIN V 4108-6:2003 Tabelle D.3:
 * 0.7 without airtightness test, 0.6 with test (window ventilation).
 */
export const DEFAULT_AIR_CHANGE_PER_H = { withoutTest: 0.7, withTest: 0.6 } as const;

/** H_V = ρ_L·c_p,L·n·V·(1 − η_rec) [W/K]. DIN V 4108-6:2003 Eq. (D.3). */
export function ventilationCoefficient_W_K(zone: BuildingZone): number {
  const V_m3 = NET_AIR_VOLUME_FACTOR * zone.heatedVolume_m3;
  return AIR_HEAT_CAPACITY_Wh_m3K * zone.airChange_per_h * V_m3 * (1 - (zone.heatRecovery ?? 0));
}

/**
 * Standard useful heat for domestic hot water in residential buildings: 12.5 kWh/(m²·a) of the
 * useful floor area A_N (DIN V 4701-10:2003-08, standard value q_tw for Wohngebäude).
 */
const HOT_WATER_DEMAND_KWH_M2A = 12.5;

/** Annual hot-water heat demand [kWh/a] for a residential building with net floor area A_N [m²]. */
export function hotWaterDemand_kWh(netFloorArea_m2: number): number {
  return HOT_WATER_DEMAND_KWH_M2A * Math.max(0, netFloorArea_m2);
}

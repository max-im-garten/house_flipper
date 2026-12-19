/**
 * Flat-rate thermal bridge surcharge ΔU_WB [W/(m²K)] added to the U-values of the envelope.
 * DIN V 4108-6:2003 §6.2.4 and GEG 2024 §24: 0.10 without proof; 0.05 for details per
 * DIN 4108 Beiblatt 2 (category A); 0.03 for category B; DIN V 18599-2 §6.2.5: 0.15 for existing
 * buildings with internal insulation on more than half of the exterior walls.
 */
export const THERMAL_BRIDGE_SURCHARGE_W_M2K = {
  none: 0,
  beiblatt2CategoryB: 0.03,
  beiblatt2CategoryA: 0.05,
  default: 0.1,
  internalInsulation: 0.15,
} as const;

export type ThermalBridgeOption = keyof typeof THERMAL_BRIDGE_SURCHARGE_W_M2K;

/** U including the flat-rate thermal bridge surcharge: U_corr = U + ΔU_WB. */
export function withThermalBridgeSurcharge(U_W_m2K: number, option: ThermalBridgeOption): number {
  return U_W_m2K + THERMAL_BRIDGE_SURCHARGE_W_M2K[option];
}

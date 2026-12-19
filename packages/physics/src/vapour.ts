/**
 * Water vapour saturation pressure [Pa] over water (θ ≥ 0 °C) and ice (θ < 0 °C).
 * DIN EN ISO 13788:2013 Annex E, Eqs. (E.7) and (E.8); also used by DIN 4108-3:2018.
 */
export function saturationPressure_Pa(theta_C: number): number {
  return theta_C >= 0
    ? 610.5 * Math.exp((17.269 * theta_C) / (237.3 + theta_C))
    : 610.5 * Math.exp((21.875 * theta_C) / (265.5 + theta_C));
}

/** Water vapour permeability of still air δ0 [kg/(m·s·Pa)]. DIN EN ISO 13788:2013 §3.1 / Table 1. */
export const DELTA_0_KG_MSPA = 2.0e-10;

/**
 * sd values at or above this count as vapour-tight ("diffusionsdicht", DIN 4108-3:2018 §3.1);
 * vapour-tight layers (μ = ∞) are clamped to it so the arithmetic stays finite.
 */
export const SD_VAPOUR_TIGHT_M = 1500;

/** Equivalent air-layer thickness sd = μ · d [m]. DIN 4108-3:2018 §3 / DIN EN ISO 12572. */
export function sd_m(mu: number, thickness_m: number): number {
  return Math.min(SD_VAPOUR_TIGHT_M, mu * thickness_m);
}

/**
 * Water vapour saturation pressure [Pa] over water (θ ≥ 0 °C) and ice (θ < 0 °C).
 * DIN EN ISO 13788:2013 Annex E, Eqs. (E.7) and (E.8); also used by DIN 4108-3:2018.
 */
export function saturationPressure_Pa(theta_C: number): number {
  return theta_C >= 0
    ? 610.5 * Math.exp((17.269 * theta_C) / (237.3 + theta_C))
    : 610.5 * Math.exp((21.875 * theta_C) / (265.5 + theta_C));
}

/**
 * Dew-point temperature [°C] for a vapour pressure [Pa]: the inverse of saturationPressure_Pa,
 * over water above 610.5 Pa (0 °C) and over ice below. DIN EN ISO 13788:2013 Annex E,
 * Eqs. (E.7) and (E.8) solved for θ.
 */
export function dewPoint_C(p_Pa: number): number {
  if (p_Pa <= 0) throw new RangeError('p_Pa must be > 0');
  const x = Math.log(p_Pa / 610.5);
  return p_Pa >= 610.5 ? (237.3 * x) / (17.269 - x) : (265.5 * x) / (21.875 - x);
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

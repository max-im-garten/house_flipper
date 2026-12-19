/**
 * Numerical parameters of the utilisation factor, monthly method: a_0 = 1, τ_0 = 16 h
 * (DIN V 4108-6:2003 §5.5; DIN EN ISO 13790:2008 Tabelle 9 uses τ_0 = 15 h).
 */
export const UTILISATION_A0 = 1;
export const UTILISATION_TAU0_h = 16;

/**
 * Wirksame Wärmespeicherfähigkeit C_wirk per V_e [Wh/(m³K)]. DIN V 4108-6:2003 Tabelle D.3:
 * light 15, heavy 50.
 */
export const C_WIRK_Wh_m3K = { light: 15, heavy: 50 } as const;

/** Time constant τ = C_wirk/(H_T + H_V) [h]. DIN EN ISO 13790:2008 Eq. (60). */
export function timeConstant_h(C_wirk_Wh_K: number, H_T_W_K: number, H_V_W_K: number): number {
  return C_wirk_Wh_K / (H_T_W_K + H_V_W_K);
}

/**
 * Gain utilisation factor for heating η_H,gn, γ = Q_g/Q_l, a = a_0 + τ/τ_0.
 * DIN V 4108-6:2003 §5.5 / DIN EN ISO 13790:2008 Eq. (59): η = (1 − γ^a)/(1 − γ^(a+1)) for
 * γ ≠ 1 and a/(a+1) for γ = 1. γ ≤ 0 (no gains) gives η = 1.
 */
export function utilisationFactor(gamma: number, tau_h: number): number {
  const a = UTILISATION_A0 + tau_h / UTILISATION_TAU0_h;
  if (gamma <= 0) return 1;
  if (Math.abs(gamma - 1) < 1e-9) return a / (a + 1);
  return (1 - gamma ** a) / (1 - gamma ** (a + 1));
}

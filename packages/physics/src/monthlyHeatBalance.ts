import type {
  BuildingZone,
  HeatBalanceResult,
  MonthlyClimateInput,
  MonthResult,
} from './heatBalanceTypes';
import { monthlySolarGains_kWh } from './solarGains';
import { envelopeArea_m2, transmissionCoefficient_W_K } from './transmission';
import { C_WIRK_Wh_m3K, timeConstant_h, utilisationFactor } from './utilisationFactor';
import { ventilationCoefficient_W_K } from './ventilationCoefficient';

/** Default internal gains q_i = 5 W/m² A_N (residential). DIN V 4108-6:2003 Tabelle D.3. */
export const DEFAULT_INTERNAL_GAINS_W_m2 = 5;
/** Default indoor set-point temperature 19 °C. DIN V 4108-6:2003 Tabelle D.3 (GEG Anlage 1). */
export const DEFAULT_THETA_I_C = 19;

interface MonthContext {
  readonly H_T_W_K: number;
  readonly H_V_W_K: number;
  readonly tau_h: number;
  readonly theta_i_C: number;
  readonly q_I_W: number;
}

function balanceMonth(
  ctx: MonthContext,
  theta_e_C: number,
  days: number,
  Q_S_kWh: number,
): MonthResult {
  const t_kh = (24 * days) / 1000; // hours of the month in kh
  const dT_K = ctx.theta_i_C - theta_e_C;
  // DIN V 4108-6:2003 Eq. (D.1)/(D.3): Q_T = H_T·(θ_i − θ_e)·t, Q_V likewise with H_V.
  const Q_T_kWh = ctx.H_T_W_K * dT_K * t_kh;
  const Q_V_kWh = ctx.H_V_W_K * dT_K * t_kh;
  // Q_I = q_i·A_N·t, DIN V 4108-6:2003 Eq. (D.7).
  const Q_I_kWh = ctx.q_I_W * t_kh;
  const Q_l_kWh = Q_T_kWh + Q_V_kWh;
  const Q_g_kWh = Q_S_kWh + Q_I_kWh;
  if (Q_l_kWh <= 0) {
    return { Q_T_kWh, Q_V_kWh, Q_S_kWh, Q_I_kWh, gamma: Infinity, eta: 0, Q_h_kWh: 0 };
  }
  const gamma = Q_g_kWh / Q_l_kWh;
  const eta = utilisationFactor(gamma, ctx.tau_h);
  // DIN V 4108-6:2003 Eq. (D.1): Q_h = Q_l − η·Q_g, not below 0.
  const Q_h_kWh = Math.max(0, Q_l_kWh - eta * Q_g_kWh);
  return { Q_T_kWh, Q_V_kWh, Q_S_kWh, Q_I_kWh, gamma, eta, Q_h_kWh };
}

/** Monthly heating demand per DIN V 4108-6:2003 (monthly method, ≡ DIN EN ISO 13790:2008). */
export function monthlyHeatBalance(
  zone: BuildingZone,
  climate: MonthlyClimateInput,
): HeatBalanceResult {
  const H_T_W_K = transmissionCoefficient_W_K(zone.elements, zone.thermalBridgeSurcharge_W_m2K);
  const H_V_W_K = ventilationCoefficient_W_K(zone);
  const C_wirk_Wh_K = C_WIRK_Wh_m3K[zone.heatCapacity] * zone.heatedVolume_m3;
  const ctx: MonthContext = {
    H_T_W_K,
    H_V_W_K,
    tau_h: timeConstant_h(C_wirk_Wh_K, H_T_W_K, H_V_W_K),
    theta_i_C: zone.theta_i_C ?? DEFAULT_THETA_I_C,
    q_I_W: (zone.internalGains_W_m2 ?? DEFAULT_INTERNAL_GAINS_W_m2) * zone.netFloorArea_m2,
  };
  const solar_kWh = monthlySolarGains_kWh(zone.elements, climate.irradiation_kWh_m2);
  const months = climate.theta_e_C.map((theta_e_C, m) =>
    balanceMonth(ctx, theta_e_C, climate.days[m] ?? 30, solar_kWh[m] ?? 0),
  );
  const area_m2 = envelopeArea_m2(zone.elements);
  return {
    months,
    Q_h_kWh_a: months.reduce((sum, r) => sum + r.Q_h_kWh, 0),
    H_T_W_K,
    H_V_W_K,
    H_T_prime_W_m2K: area_m2 > 0 ? H_T_W_K / area_m2 : 0,
    envelopeArea_m2: area_m2,
    A_V_ratio_1_m: zone.heatedVolume_m3 > 0 ? area_m2 / zone.heatedVolume_m3 : 0,
  };
}

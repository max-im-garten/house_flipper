export type EnvelopeBoundary = 'outdoor' | 'ground' | 'unheated';

export interface EnvelopeElement {
  readonly id: string;
  readonly kind: 'wall' | 'roof' | 'floor' | 'ceiling' | 'window' | 'door';
  readonly area_m2: number;
  readonly U_W_m2K: number;
  readonly boundary: EnvelopeBoundary;
  /** Temperature correction factor F_x; default from DIN V 4108-6 Tabelle 3 by kind/boundary. */
  readonly Fx?: number;
  readonly azimuth_deg?: number; // 0 = N, 90 = E, 180 = S, 270 = W
  readonly tilt_deg?: number; // 90 = vertical, 0 = horizontal
  /** Windows: total solar energy transmittance at normal incidence, frame fraction, shading factor. */
  readonly g_perp?: number;
  readonly frameFraction?: number;
  readonly shadingFactor?: number;
}

export interface BuildingZone {
  readonly heatedVolume_m3: number; // V_e (external dimensions)
  readonly netFloorArea_m2: number; // A_N
  readonly elements: readonly EnvelopeElement[];
  readonly thermalBridgeSurcharge_W_m2K: number; // ΔU_WB applied to the total envelope area
  readonly airChange_per_h: number; // n, see DEFAULT_AIR_CHANGE_PER_H
  readonly heatRecovery?: number; // 0..1 for balanced ventilation
  readonly internalGains_W_m2?: number;
  readonly heatCapacity: 'light' | 'heavy';
  readonly theta_i_C?: number;
}

export interface MonthlyClimateInput {
  readonly theta_e_C: readonly number[]; // 12 monthly means
  readonly days: readonly number[]; // 12
  /** Monthly irradiation [kWh/m²] on a surface with this orientation. */
  readonly irradiation_kWh_m2: (azimuth_deg: number, tilt_deg: number) => readonly number[];
}

export interface MonthResult {
  readonly Q_T_kWh: number;
  readonly Q_V_kWh: number;
  readonly Q_S_kWh: number;
  readonly Q_I_kWh: number;
  readonly gamma: number;
  readonly eta: number;
  readonly Q_h_kWh: number;
}

export interface HeatBalanceResult {
  readonly months: readonly MonthResult[];
  readonly Q_h_kWh_a: number;
  readonly H_T_W_K: number;
  readonly H_V_W_K: number;
  readonly H_T_prime_W_m2K: number; // H_T / Σ envelope area (GEG Anlage 1)
  readonly envelopeArea_m2: number;
  readonly A_V_ratio_1_m: number;
}

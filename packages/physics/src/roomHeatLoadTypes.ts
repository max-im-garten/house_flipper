// Structurally identical to VentilationKind in @hf/model (not on this branch yet; the main session unifies).
export type HeatLoadVentilationKind = 'window' | 'exhaustAir' | 'balanced';

export interface RoomSurface {
  readonly area_m2: number;
  /** For 'ground': the equivalent U-value U_equiv incl. the soil resistance. */
  readonly U_W_m2K: number;
  readonly boundary: 'outdoor' | 'ground' | 'unheated' | 'adjacentRoom';
  readonly adjacentTemp_C?: number; // for adjacentRoom
  readonly b_u?: number; // for unheated (default per standard)
}

export interface RoomHeatLoadInput {
  readonly id: string;
  readonly theta_int_C: number;
  readonly volume_m3: number; // internal air volume
  readonly floorArea_m2: number;
  readonly surfaces: readonly RoomSurface[];
  readonly minAirChange_per_h?: number;
}

export interface DesignConditions {
  readonly theta_e_C: number; // design outdoor temperature
  readonly theta_me_C: number; // annual mean outdoor temperature (ground)
  readonly n50_per_h: number;
  readonly ventilationKind: HeatLoadVentilationKind;
  readonly heatRecovery?: number;
  readonly thermalBridgeSurcharge_W_m2K: number;
}

export interface RoomHeatLoad {
  readonly id: string;
  readonly phi_T_W: number;
  readonly phi_V_W: number;
  readonly phi_HL_W: number;
}

import { AIR_HEAT_CAPACITY_Wh_m3K } from './ventilationCoefficient';
import { DEFAULT_MIN_AIR_CHANGE_PER_H } from './designTemperatures';
import type {
  DesignConditions,
  RoomHeatLoad,
  RoomHeatLoadInput,
  RoomSurface,
} from './roomHeatLoadTypes';

/** Default temperature reduction factor b_u = 0.5 for unheated rooms. DIN EN 12831-1:2017 Anhang B (table number to be verified) / DIN/TS 12831-1:2020. */
export const DEFAULT_B_U = 0.5;
/** Ground-temperature correction f_g1 = 1.45 (annual temperature variation). DIN EN 12831-1:2017 §6.3.3 (simplified method). */
export const F_G1 = 1.45;
/** Groundwater correction G_w = 1 (groundwater table deeper than 1 m below the floor). */
export const G_W = 1;
/** Wind-exposure coefficient e = 0.03 (moderate shielding, one exposed facade); height factor ε = 1. DIN EN 12831-1:2017 §6.3.2 / Anhang B (table number to be verified). */
export const INFILTRATION_E = 0.03;
export const INFILTRATION_EPSILON = 1;

function surfaceTransmission_W(
  s: RoomSurface,
  theta_int_C: number,
  design: DesignConditions,
): number {
  const dT_K = theta_int_C - design.theta_e_C;
  switch (s.boundary) {
    case 'outdoor':
      // DIN EN 12831-1:2017 Eq. (7): H_T,ie = Σ A·(U + ΔU_tb)·e_k, e_k = 1.
      return s.area_m2 * (s.U_W_m2K + design.thermalBridgeSurcharge_W_m2K) * dT_K;
    case 'unheated':
      // Eq. (11): H_T,iue = Σ A·U·b_u.
      return s.area_m2 * s.U_W_m2K * (s.b_u ?? DEFAULT_B_U) * dT_K;
    case 'ground': {
      // Eq. (13) simplified method: H_T,ig = f_g1·f_g2·Σ(A·U_equiv)·G_w, f_g2 = (θ_int − θ_m,e)/(θ_int − θ_e).
      const f_g2 = (theta_int_C - design.theta_me_C) / dT_K;
      return F_G1 * f_g2 * s.area_m2 * s.U_W_m2K * G_W * dT_K;
    }
    case 'adjacentRoom':
      // Eq. (17): H_T,ia = Σ A·U·f_ia, f_ia = (θ_int − θ_adj)/(θ_int − θ_e) -> Φ = A·U·(θ_int − θ_adj).
      return s.area_m2 * s.U_W_m2K * (theta_int_C - (s.adjacentTemp_C ?? design.theta_e_C));
  }
}

/** Design air flow V̇ = max(V̇_inf, V̇_min) [m³/h]. DIN EN 12831-1:2017 §6.3.2 (Eq. (22)–(26)). */
export function designAirFlow_m3_h(room: RoomHeatLoadInput, design: DesignConditions): number {
  // V̇_inf = 2·V·n50·e·ε (infiltration, EN 12831-1:2017 Eq. (23) simplified)
  const V_inf_m3_h = 2 * room.volume_m3 * design.n50_per_h * INFILTRATION_E * INFILTRATION_EPSILON;
  let V_min_m3_h = (room.minAirChange_per_h ?? DEFAULT_MIN_AIR_CHANGE_PER_H) * room.volume_m3;
  // Balanced ventilation: supply air is preheated by the recovery; simplification, see HEAT_BALANCE.md.
  if (design.ventilationKind === 'balanced') V_min_m3_h *= 1 - (design.heatRecovery ?? 0);
  return Math.max(V_inf_m3_h, V_min_m3_h);
}

/** Ventilation heat loss Φ_V = 0.34·V̇·(θ_int − θ_e). DIN EN 12831-1:2017 §6.3.2. */
function ventilationLoss_W(room: RoomHeatLoadInput, design: DesignConditions): number {
  return (
    AIR_HEAT_CAPACITY_Wh_m3K *
    designAirFlow_m3_h(room, design) *
    (room.theta_int_C - design.theta_e_C)
  );
}

/** Design heat load of one room Φ_HL = Φ_T + Φ_V. DIN EN 12831-1:2017 Eq. (3) (without heating-up reserve). */
export function roomHeatLoad(room: RoomHeatLoadInput, design: DesignConditions): RoomHeatLoad {
  const phi_T_W = room.surfaces.reduce(
    (sum, s) => sum + surfaceTransmission_W(s, room.theta_int_C, design),
    0,
  );
  const phi_V_W = ventilationLoss_W(room, design);
  return { id: room.id, phi_T_W, phi_V_W, phi_HL_W: phi_T_W + phi_V_W };
}

/** Building heat load as the sum of the room loads (internal transfers between heated rooms are not netted; see HEAT_BALANCE.md). */
export function buildingHeatLoad(
  rooms: readonly RoomHeatLoadInput[],
  design: DesignConditions,
): { rooms: readonly RoomHeatLoad[]; total_W: number } {
  const results = rooms.map((r) => roomHeatLoad(r, design));
  return { rooms: results, total_W: results.reduce((sum, r) => sum + r.phi_HL_W, 0) };
}

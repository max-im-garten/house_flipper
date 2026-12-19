import { describe, expect, it } from 'vitest';
import { buildingHeatLoad, roomHeatLoad } from './roomHeatLoad';
import type { DesignConditions, RoomHeatLoadInput } from './roomHeatLoadTypes';
import { DESIGN_INDOOR_TEMP_C } from './designTemperatures';

const design: DesignConditions = {
  theta_e_C: -12,
  theta_me_C: 9,
  n50_per_h: 3,
  ventilationKind: 'window',
  thermalBridgeSurcharge_W_m2K: 0.05,
};

// Room 4 m × 5 m × 2.5 m: V = 50 m³, floor 20 m². θ_int = 20 °C, Δθ = 32 K.
const living: RoomHeatLoadInput = {
  id: 'living',
  theta_int_C: 20,
  volume_m3: 50,
  floorArea_m2: 20,
  surfaces: [
    { area_m2: 8, U_W_m2K: 0.3, boundary: 'outdoor' },
    { area_m2: 2, U_W_m2K: 1.3, boundary: 'outdoor' },
  ],
};

describe('roomHeatLoad', () => {
  // Hand calculation (not a standard worked example):
  // H_T,ie = 8·(0.3+0.05) + 2·(1.3+0.05) = 2.8 + 2.7 = 5.5 W/K -> Φ_T = 5.5·32 = 176 W
  // V̇_inf = 2·50·3·0.03·1 = 9 m³/h; V̇_min = 0.5·50 = 25 m³/h -> max = 25
  // Φ_V = 0.34·25·32 = 272 W; Φ_HL = 448 W
  it('single room with outdoor surfaces', () => {
    const r = roomHeatLoad(living, design);
    expect(r.phi_T_W).toBeCloseTo(176, 9);
    expect(r.phi_V_W).toBeCloseTo(272, 9);
    expect(r.phi_HL_W).toBeCloseTo(448, 9);
  });

  // Infiltration governs: n50 = 20 -> V̇_inf = 2·50·20·0.03 = 60 m³/h -> Φ_V = 0.34·60·32 = 652.8 W
  it('uses infiltration when it exceeds the minimum air change', () => {
    const r = roomHeatLoad(living, { ...design, n50_per_h: 20 });
    expect(r.phi_V_W).toBeCloseTo(652.8, 9);
  });

  // Balanced, 80 % recovery: V̇_min = 25·0.2 = 5 m³/h < V̇_inf 9 -> Φ_V = 0.34·9·32 = 97.92 W
  it('reduces the hygienic air flow with heat recovery', () => {
    const r = roomHeatLoad(living, { ...design, ventilationKind: 'balanced', heatRecovery: 0.8 });
    expect(r.phi_V_W).toBeCloseTo(97.92, 9);
  });

  // Partition 10 m², U = 1.5 to a room at 15 °C: Φ = 10·1.5·(20 − 15) = 75 W
  it('adjacent colder room', () => {
    const room: RoomHeatLoadInput = {
      ...living,
      surfaces: [{ area_m2: 10, U_W_m2K: 1.5, boundary: 'adjacentRoom', adjacentTemp_C: 15 }],
    };
    expect(roomHeatLoad(room, design).phi_T_W).toBeCloseTo(75, 9);
  });

  // Unheated room, default b_u = 0.5: 10·1.5·0.5·32 = 240 W; explicit b_u = 0.3: 144 W
  it('unheated neighbour with default and explicit b_u', () => {
    const s = { area_m2: 10, U_W_m2K: 1.5, boundary: 'unheated' as const };
    expect(roomHeatLoad({ ...living, surfaces: [s] }, design).phi_T_W).toBeCloseTo(240, 9);
    expect(roomHeatLoad({ ...living, surfaces: [{ ...s, b_u: 0.3 }] }, design).phi_T_W).toBeCloseTo(
      144,
      9,
    );
  });

  // Ground floor 20 m², U_equiv 0.35: f_g2 = (20 − 9)/32 = 0.34375;
  // H_T,ig = 1.45·0.34375·20·0.35·1 = 3.48906 W/K -> Φ = 111.65 W
  it('ground-floor room (simplified ground method)', () => {
    const room: RoomHeatLoadInput = {
      ...living,
      surfaces: [{ area_m2: 20, U_W_m2K: 0.35, boundary: 'ground' }],
    };
    expect(roomHeatLoad(room, design).phi_T_W).toBeCloseTo(111.65, 2);
  });

  it('building total is the sum of the rooms', () => {
    const bath: RoomHeatLoadInput = {
      ...living,
      id: 'bath',
      theta_int_C: DESIGN_INDOOR_TEMP_C.bathroom,
    };
    const b = buildingHeatLoad([living, bath], design);
    expect(b.rooms).toHaveLength(2);
    expect(b.total_W).toBeCloseTo(b.rooms[0]!.phi_HL_W + b.rooms[1]!.phi_HL_W, 9);
    // bathroom 24 °C, Δθ = 36 K: Φ_T = 5.5·36 = 198, Φ_V = 0.34·25·36 = 306 -> 504
    expect(b.rooms[1]!.phi_HL_W).toBeCloseTo(504, 9);
  });
});

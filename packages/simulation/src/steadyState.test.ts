import {
  designAirFlow_m3_h,
  roomHeatLoad,
  type DesignConditions,
  type RoomHeatLoadInput,
} from '@hf/physics';
import { describe, expect, it } from 'vitest';
import { coldSnapScenario } from './scenario';
import type { SimElement, SimModel, SimRoom } from './simModel';
import { simulate } from './simulate';

/**
 * Steady-state limit: with constant outdoor conditions and ideal thermostats the simulated
 * heat input per room must equal the stage-4 room heat load Φ_T + Φ_V (DIN EN 12831-1) for the
 * same surfaces, U-values and air flows.
 */
const design: DesignConditions = {
  theta_e_C: -12,
  theta_me_C: 9,
  n50_per_h: 4,
  ventilationKind: 'window',
  thermalBridgeSurcharge_W_m2K: 0.05,
};

const masonry = [
  { thickness_m: 0.05, R_m2K_W: 0.1, C_J_m2K: 60_000 },
  { thickness_m: 0.05, R_m2K_W: 0.1, C_J_m2K: 60_000 },
  { thickness_m: 0.05, R_m2K_W: 1.5, C_J_m2K: 2_000 },
];
const wallR = 0.13 + 1.7 + 0.04; // U = 0.5155
const partition = [{ thickness_m: 0.05, R_m2K_W: 0.2, C_J_m2K: 100_000 }];
const partitionR = 0.13 + 0.2 + 0.13;

function el(roomId: string, far: SimElement['far'], area_m2: number, outdoor: boolean): SimElement {
  const cells = outdoor ? masonry : partition;
  return {
    key: `${roomId}:${far.type}:${area_m2}`,
    kind: 'wall',
    roomId,
    far,
    area_m2,
    cells,
    Rsi_m2K_W: 0.13,
    Rse_m2K_W: outdoor ? 0.04 : 0.13,
    thermalBridge_W_K: far.type === 'outdoor' ? design.thermalBridgeSurcharge_W_m2K * area_m2 : 0,
  };
}

const heatLoadInput = (id: string, theta: number, volume: number): RoomHeatLoadInput => ({
  id,
  theta_int_C: theta,
  volume_m3: volume,
  floorArea_m2: volume / 2.5,
  surfaces: [],
});

function room(id: string, setpoint_C: number, volume_m3: number): SimRoom {
  return {
    id,
    name: id,
    use: 'living',
    setpoint_C,
    floorArea_m2: volume_m3 / 2.5,
    volume_m3,
    ventilation_W_K: 0.34 * designAirFlow_m3_h(heatLoadInput(id, setpoint_C, volume_m3), design),
    internalGains_W: 0,
    heater: { maxPower_W: 1e6, underfloorShare: 0, ideal: true, band_K: 1e-3 },
  };
}

describe('steady-state limit', () => {
  it('equals the stage-4 room heat load (transmission + ventilation)', () => {
    const model: SimModel = {
      rooms: [room('a', 20, 50), room('b', 24, 30)],
      elements: [
        el('a', { type: 'outdoor' }, 25, true),
        el('a', { type: 'unheated', b_u: 0.5 }, 20, false),
        el('a', { type: 'room', roomId: 'b' }, 10, false),
        el('b', { type: 'outdoor' }, 12, true),
      ],
      openings: [
        { roomId: 'a', far: { type: 'outdoor' }, area_m2: 4, U_W_m2K: 1.3, thermalBridge_W_K: 0.2 },
      ],
    };
    const r = simulate(model, coldSnapScenario(-12, 9, 1, undefined, 60));
    const last = r.hours - 1;
    const Ta = r.roomTemp_C[0]?.[last] ?? 0;
    const Tb = r.roomTemp_C[1]?.[last] ?? 0;
    const a = roomHeatLoad(
      {
        ...heatLoadInput('a', Ta, 50),
        surfaces: [
          { area_m2: 25, U_W_m2K: 1 / wallR, boundary: 'outdoor' },
          { area_m2: 20, U_W_m2K: 1 / partitionR, boundary: 'unheated', b_u: 0.5 },
          { area_m2: 10, U_W_m2K: 1 / partitionR, boundary: 'adjacentRoom', adjacentTemp_C: Tb },
          { area_m2: 4, U_W_m2K: 1.3, boundary: 'outdoor' },
        ],
      },
      design,
    );
    const b = roomHeatLoad(
      {
        ...heatLoadInput('b', Tb, 30),
        surfaces: [
          { area_m2: 12, U_W_m2K: 1 / wallR, boundary: 'outdoor' },
          { area_m2: 10, U_W_m2K: 1 / partitionR, boundary: 'adjacentRoom', adjacentTemp_C: Ta },
        ],
      },
      design,
    );
    expect(Ta).toBeCloseTo(20, 2);
    expect(Tb).toBeCloseTo(24, 2);
    // The unheated space follows the room setpoint (b_u = 0.5), as in stage 4.
    expect(Math.abs((r.heating_W[0]?.[last] ?? 0) / a.phi_HL_W - 1)).toBeLessThan(0.005);
    expect(Math.abs((r.heating_W[1]?.[last] ?? 0) / b.phi_HL_W - 1)).toBeLessThan(0.005);
  });
});

import { describe, expect, it } from 'vitest';
import type { BuildingZone } from './heatBalanceTypes';
import { ventilationCoefficient_W_K } from './ventilationCoefficient';

const zone: BuildingZone = {
  heatedVolume_m3: 500,
  netFloorArea_m2: 160,
  elements: [],
  thermalBridgeSurcharge_W_m2K: 0.05,
  airChange_per_h: 0.7,
  heatCapacity: 'light',
};

describe('ventilationCoefficient_W_K', () => {
  // Hand calculation: V = 0.76·500 = 380 m³; H_V = 0.34·0.7·380 = 90.44 W/K
  it('uses 0.76·V_e and 0.34 Wh/(m³K)', () => {
    expect(ventilationCoefficient_W_K(zone)).toBeCloseTo(90.44, 9);
  });

  it('reduces H_V with heat recovery', () => {
    expect(ventilationCoefficient_W_K({ ...zone, heatRecovery: 0.8 })).toBeCloseTo(18.088, 9);
  });
});

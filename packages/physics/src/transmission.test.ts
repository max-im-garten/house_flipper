import { describe, expect, it } from 'vitest';
import type { EnvelopeElement } from './heatBalanceTypes';
import { defaultFx, transmissionCoefficient_W_K } from './transmission';

const box: EnvelopeElement[] = [
  { id: 'w', kind: 'wall', area_m2: 100, U_W_m2K: 0.5, boundary: 'outdoor' },
  { id: 'r', kind: 'roof', area_m2: 100, U_W_m2K: 0.25, boundary: 'outdoor' },
  { id: 'f', kind: 'floor', area_m2: 100, U_W_m2K: 0.4, boundary: 'ground' },
  {
    id: 'win',
    kind: 'window',
    area_m2: 20,
    U_W_m2K: 1.3,
    boundary: 'outdoor',
    azimuth_deg: 180,
    tilt_deg: 90,
    g_perp: 0.6,
  },
];

describe('transmissionCoefficient_W_K', () => {
  // Hand calculation (not a standard worked example):
  // walls 100·0.5 = 50; roof 100·0.25 = 25; floor F_x 0.6·0.4·100 = 24; window 1.3·20 = 26;
  // thermal bridges 0.05·(100+100+100+20) = 16  ->  H_T = 141 W/K
  it('sums F_x·U·A plus the thermal bridge surcharge', () => {
    expect(transmissionCoefficient_W_K(box, 0.05)).toBeCloseTo(141, 9);
  });

  it('takes defaults from DIN V 4108-6 Tabelle 3 and honours an explicit F_x', () => {
    expect(defaultFx({ kind: 'wall', boundary: 'unheated' })).toBe(0.5);
    expect(defaultFx({ kind: 'ceiling', boundary: 'unheated' })).toBe(0.8);
    const e: EnvelopeElement = { ...box[0]!, boundary: 'unheated', Fx: 0.3 };
    expect(transmissionCoefficient_W_K([e], 0)).toBeCloseTo(15, 9);
  });
});

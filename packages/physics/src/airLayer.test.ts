import { describe, expect, it } from 'vitest';
import { unventilatedAirLayerResistance_m2K_W as rAir } from './airLayer';

describe('unventilated air layer (DIN EN ISO 6946:2018 Table 8)', () => {
  it('returns the table values', () => {
    expect(rAir(0.025, 'horizontal')).toBeCloseTo(0.18, 6);
    expect(rAir(0.05, 'downward')).toBeCloseTo(0.21, 6);
    expect(rAir(0.1, 'upward')).toBeCloseTo(0.16, 6);
    expect(rAir(0.3, 'downward')).toBeCloseTo(0.23, 6);
  });

  it('interpolates linearly and caps above 300 mm', () => {
    // 20 mm horizontal: between 15 mm (0.17) and 25 mm (0.18) → 0.175
    expect(rAir(0.02, 'horizontal')).toBeCloseTo(0.175, 6);
    // 75 mm downward: between 50 mm (0.21) and 100 mm (0.22) → 0.215
    expect(rAir(0.075, 'downward')).toBeCloseTo(0.215, 6);
    expect(rAir(0.5, 'horizontal')).toBeCloseTo(0.18, 6);
  });
});

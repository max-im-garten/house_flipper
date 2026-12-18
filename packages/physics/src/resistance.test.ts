import { describe, expect, it } from 'vitest';
import { layerResistance_m2K_W } from './resistance';

describe('layerResistance_m2K_W', () => {
  it('computes R = d/λ for 16 cm EPS 035', () => {
    // 0.16 m / 0.035 W/mK = 4.571 m²K/W
    expect(layerResistance_m2K_W(0.16, 0.035)).toBeCloseTo(4.571, 3);
  });

  it('rejects non-physical inputs', () => {
    expect(() => layerResistance_m2K_W(0.1, 0)).toThrow(RangeError);
    expect(() => layerResistance_m2K_W(-0.1, 0.04)).toThrow(RangeError);
  });
});

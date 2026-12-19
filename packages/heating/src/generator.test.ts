import { describe, expect, it } from 'vitest';
import { generatorExpenditure } from './generator';

describe('generatorExpenditure (DIN V 4701-10 Tab. C.3-4, A_N = 100 m²)', () => {
  it('returns the tabulated condensing values at 70/55, 55/45 and 35/28', () => {
    expect(generatorExpenditure('gasCondensing', 2020, 55)).toBeCloseTo(1.08, 10);
    expect(generatorExpenditure('gasCondensing', 2020, 45)).toBeCloseTo(1.05, 10);
    expect(generatorExpenditure('oilCondensing', 2020, 28)).toBeCloseTo(1.0, 10);
  });

  it('interpolates linearly between support points and clamps outside', () => {
    expect(generatorExpenditure('gasCondensing', 2020, 50)).toBeCloseTo(1.065, 10);
    expect(generatorExpenditure('gasCondensing', 2020, 70)).toBeCloseTo(1.08, 10);
    expect(generatorExpenditure('gasCondensing', 2020, 20)).toBeCloseTo(1.0, 10);
  });

  it('is worse for old low-temperature boilers than for new ones and condensing boilers', () => {
    const old = generatorExpenditure('gasLowTemperature', 1985, 45);
    const nt = generatorExpenditure('gasLowTemperature', 2000, 45);
    expect(old).toBe(1.38);
    expect(nt).toBe(1.15);
    expect(generatorExpenditure('gasCondensing', 2020, 45)).toBeLessThan(nt);
  });

  it('gives direct-electric exactly 1', () => {
    expect(generatorExpenditure('electricDirect', undefined, 40)).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { dewPoint_C, saturationPressure_Pa, sd_m, SD_VAPOUR_TIGHT_M } from './vapour';

describe('saturation pressure (DIN EN ISO 13788 Annex E)', () => {
  it('matches the tabulated values of DIN 4108-3 within 0.5 %', () => {
    // Tabulated: 20 °C 2337 Pa, 12 °C 1402 Pa, 10 °C 1227 Pa, 0 °C 611 Pa, −5 °C 401 Pa,
    // −10 °C 260 Pa.
    const cases: [number, number][] = [
      [20, 2337],
      [12, 1402],
      [10, 1227],
      [0, 611],
      [-5, 401],
      [-10, 260],
    ];
    for (const [t, p] of cases) {
      expect(Math.abs(saturationPressure_Pa(t) - p) / p, `${t} °C`).toBeLessThan(0.005);
    }
  });

  it('computes sd = μ·d and clamps vapour-tight layers', () => {
    expect(sd_m(100, 0.18)).toBeCloseTo(18, 9);
    expect(sd_m(Infinity, 0.001)).toBe(SD_VAPOUR_TIGHT_M);
  });
});

describe('dew point (inverse of DIN EN ISO 13788 Annex E)', () => {
  it('gives 9,3 °C for the design indoor climate 20 °C / 50 % (DIN 4108-2 §6.2)', () => {
    expect(dewPoint_C(0.5 * 2337)).toBeCloseTo(9.3, 1);
  });

  it('inverts the saturation pressure above and below 0 °C', () => {
    for (const t of [-15, -5, 0, 5, 12, 20]) {
      expect(dewPoint_C(saturationPressure_Pa(t))).toBeCloseTo(t, 9);
    }
  });
});

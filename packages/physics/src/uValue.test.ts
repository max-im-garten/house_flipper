import { describe, expect, it } from 'vitest';
import type { ThermalLayer } from './thermalLayer';
import { uValue } from './uValue';

/**
 * Reference values are hand calculations that follow DIN EN ISO 6946:2018 step by step (the
 * arithmetic is written out next to each case so it can be checked). They are meant to be
 * cross-checked against ubakus.de in the stage-3 HF gate.
 */
const within1Percent = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected) / expected).toBeLessThan(0.01);

describe('U-value per DIN EN ISO 6946:2018', () => {
  it('homogeneous wall: plaster, brick, 14 cm EPS, render', () => {
    // R_T = 0.13 + 0.015/1.0 + 0.24/0.58 + 0.14/0.036 + 0.01/0.7 + 0.04 = 4.5020 → U = 0.2221
    const layers: ThermalLayer[] = [
      { thickness_m: 0.015, lambda_W_mK: 1.0 },
      { thickness_m: 0.24, lambda_W_mK: 0.58 },
      { thickness_m: 0.14, lambda_W_mK: 0.036 },
      { thickness_m: 0.01, lambda_W_mK: 0.7 },
    ];
    const r = uValue({ layers, direction: 'horizontal', exterior: 'outdoor' });
    within1Percent(r.R_T_m2K_W, 4.502);
    within1Percent(r.U_W_m2K, 0.2221);
    expect(r.relativeError).toBe(0);
  });

  it('pitched roof with rafters: upper/lower limit method (§6.7.2)', () => {
    // Gypsum board 12.5 mm λ 0.25 | 180 mm mineral wool λ 0.035 with 12 % rafters λ 0.13 |
    // 60 mm wood fibre λ 0.045; heat flow upward: R_si 0.10, R_se 0.04.
    // Section a (insulation): R = 0.14 + 0.05 + 5.1429 + 1.3333 = 6.6662
    // Section b (rafter):     R = 0.14 + 0.05 + 1.3846 + 1.3333 = 2.9079
    // R' = 1 / (0.88/6.6662 + 0.12/2.9079) = 5.7712
    // R'' = 0.14 + 0.05 + 0.18/(0.88·0.035 + 0.12·0.13) + 1.3333 = 5.4026
    // R_T = 5.5869, U = 0.1790, e = 3.3 %
    const layers: ThermalLayer[] = [
      { thickness_m: 0.0125, lambda_W_mK: 0.25 },
      {
        thickness_m: 0.18,
        lambda_W_mK: 0.035,
        inhomogeneous: { lambda_W_mK: 0.13, fraction: 0.12 },
      },
      { thickness_m: 0.06, lambda_W_mK: 0.045 },
    ];
    const r = uValue({ layers, direction: 'upward', exterior: 'outdoor' });
    within1Percent(r.RUpper_m2K_W, 5.7712);
    within1Percent(r.RLower_m2K_W, 5.4026);
    within1Percent(r.U_W_m2K, 0.179);
    within1Percent(r.relativeError, 0.033);
  });

  it('unventilated cavity counts with its Table 8 resistance', () => {
    // 0.13 + 0.115/0.68 + 0.18 (40 mm, horizontal) + 0.24/0.58 + 0.04 = 0.9329 → U = 1.0719
    const layers: ThermalLayer[] = [
      { thickness_m: 0.115, lambda_W_mK: 0.68 },
      { thickness_m: 0.04, airLayer: 'unventilated' },
      { thickness_m: 0.24, lambda_W_mK: 0.58 },
    ];
    within1Percent(
      uValue({ layers, direction: 'horizontal', exterior: 'outdoor' }).U_W_m2K,
      1.0719,
    );
  });

  it('well-ventilated layer: ignores it and the cladding, R_se = R_si (§6.9.4)', () => {
    // 0.13 + 0.015/0.7 + 0.175/0.99 + 0.12/0.035 + 0.13 = 3.8868 → U = 0.2573
    const layers: ThermalLayer[] = [
      { thickness_m: 0.015, lambda_W_mK: 0.7 },
      { thickness_m: 0.175, lambda_W_mK: 0.99 },
      { thickness_m: 0.12, lambda_W_mK: 0.035 },
      { thickness_m: 0.04, airLayer: 'wellVentilated' },
      { thickness_m: 0.02, lambda_W_mK: 0.13 },
    ];
    within1Percent(
      uValue({ layers, direction: 'horizontal', exterior: 'outdoor' }).U_W_m2K,
      0.2573,
    );
  });

  it('slightly ventilated layer: mean of unventilated and well ventilated (A_v = 1000 mm²/m)', () => {
    const base: ThermalLayer[] = [
      { thickness_m: 0.175, lambda_W_mK: 0.99 },
      { thickness_m: 0.12, lambda_W_mK: 0.035 },
    ];
    const cladding: ThermalLayer = { thickness_m: 0.02, lambda_W_mK: 0.13 };
    const run = (v: NonNullable<ThermalLayer['airLayer']>) =>
      uValue({
        layers: [...base, { thickness_m: 0.04, airLayer: v }, cladding],
        direction: 'horizontal',
        exterior: 'outdoor',
      }).R_T_m2K_W;
    expect(run('slightlyVentilated')).toBeCloseTo(
      (run('unventilated') + run('wellVentilated')) / 2,
      9,
    );
  });

  it('uses R_se = 0 against ground, R_si on both sides between heated rooms', () => {
    const layers: ThermalLayer[] = [{ thickness_m: 0.2, lambda_W_mK: 2.0 }];
    // ground, downward: 0.17 + 0.1 + 0 = 0.27
    within1Percent(uValue({ layers, direction: 'downward', exterior: 'ground' }).R_T_m2K_W, 0.27);
    // interior wall: 0.13 + 0.1 + 0.13 = 0.36
    within1Percent(
      uValue({ layers, direction: 'horizontal', exterior: 'interior' }).R_T_m2K_W,
      0.36,
    );
  });

  it('treats foils without λ as R = 0', () => {
    const layers: ThermalLayer[] = [
      { thickness_m: 0.1, lambda_W_mK: 0.04 },
      { thickness_m: 0.0002, sd_m: 2.3 },
    ];
    within1Percent(
      uValue({ layers, direction: 'horizontal', exterior: 'outdoor' }).R_T_m2K_W,
      2.67,
    );
  });
});

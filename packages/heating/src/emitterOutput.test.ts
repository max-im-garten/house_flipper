import { describe, expect, it } from 'vitest';
import { EN442_RATED_DT_K, logMeanTempDiff_K, radiatorOutput_W } from './emitterOutput';
import { floorOutputLimit_W_m2, underfloorOutput_W } from './underfloorOutput';

describe('emitter output (DIN EN 442-2)', () => {
  it('rated ΔT_ln for 75/65/20 is 49.83 K', () => {
    expect(EN442_RATED_DT_K).toBeCloseTo(49.83, 2);
  });

  it('55/45/20 with n = 1.3 gives about 51 % of the rated output', () => {
    // Hand calculation: ΔT_ln = 10 / ln(35/25) = 29.72 K; (29.72 / 49.83)^1.3 = 0.511.
    // Published conversion tables for n = 1.3 list 0.51 for 55/45/20.
    expect(logMeanTempDiff_K(55, 45, 20)).toBeCloseTo(29.72, 2);
    expect(radiatorOutput_W(1000, 1.3, 55, 45, 20)).toBeCloseTo(511, 0);
  });

  it('45/35/20 with n = 1.3 gives about 32 %', () => {
    // ΔT_ln = 10 / ln(25/15) = 19.58 K; (19.58 / 49.83)^1.3 = 0.297.
    expect(radiatorOutput_W(1000, 1.3, 45, 35, 20)).toBeCloseTo(297, 0);
  });

  it('handles the degenerate cases', () => {
    expect(logMeanTempDiff_K(20, 18, 20)).toBe(0);
    expect(logMeanTempDiff_K(30, 18, 20)).toBe(5);
    expect(logMeanTempDiff_K(50, 50, 20)).toBe(30);
    expect(radiatorOutput_W(1000, 1.3, 75, 65, 20)).toBeCloseTo(1000, 6);
  });
});

describe('underfloor output (DIN EN 1264-2)', () => {
  it('floor-surface limit at 29 °C and 20 °C room is about 100 W/m²', () => {
    // 8.92 · 9^1.1 = 8.92 · 11.21 = 100.0
    expect(floorOutputLimit_W_m2(29, 20)).toBeCloseTo(100, 0);
  });

  it('scales linearly with Δθ_H and is capped at the limit', () => {
    const u = { area_m2: 10, specificOutput_W_m2: 50, ratedFlow_C: 35, ratedReturn_C: 30 };
    expect(underfloorOutput_W(u, 35, 30, 20)).toBeCloseTo(500, 6);
    // Δθ_H(35/30/20) = 5 / ln(15/10) = 12.33 K; Δθ_H(45/35/20) = 19.58 K → 79.4 W/m²
    expect(underfloorOutput_W(u, 45, 35, 20)).toBeCloseTo(794, 0);
    expect(underfloorOutput_W(u, 70, 60, 20)).toBeCloseTo(1000, 0);
  });
});

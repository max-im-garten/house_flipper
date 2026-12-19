import { describe, expect, it } from 'vitest';
import { timeConstant_h, utilisationFactor } from './utilisationFactor';

describe('utilisationFactor', () => {
  // Hand calculation: τ = 16 h -> a = 1 + 16/16 = 2. γ = 0.5: η = (1 − 0.25)/(1 − 0.125) = 0.857142857
  it('evaluates (1 − γ^a)/(1 − γ^(a+1))', () => {
    expect(utilisationFactor(0.5, 16)).toBeCloseTo(0.857142857, 8);
  });

  // γ = 1 -> a/(a+1) = 2/3
  it('uses a/(a+1) at γ = 1', () => {
    expect(utilisationFactor(1, 16)).toBeCloseTo(2 / 3, 9);
  });

  it('is 1 without gains and falls with rising γ', () => {
    expect(utilisationFactor(0, 30)).toBe(1);
    expect(utilisationFactor(2, 30)).toBeLessThan(utilisationFactor(1, 30));
  });

  // 7500 Wh/K / (141 + 90.44) W/K = 32.41 h
  it('computes the time constant', () => {
    expect(timeConstant_h(7500, 141, 90.44)).toBeCloseTo(32.4058, 3);
  });
});

import { describe, expect, it } from 'vitest';
import { investment } from './investment';

describe('investment', () => {
  it('area-based cost, 15 % BEG subsidy and simple payback', () => {
    // C10 130–190 €/m² × 50 m² = 6 500–9 500 €, mid 8 000 €; 15 % → 1 200 €; net 6 800 €.
    const inv = investment('wall-inside-wood-fibre-clay', 'exteriorWall', 50, 400, true);
    expect(inv?.cost_min_EUR).toBe(6500);
    expect(inv?.cost_max_EUR).toBe(9500);
    expect(inv?.funding_EUR).toBeCloseTo(1200);
    expect(inv?.net_EUR).toBeCloseTo(6800);
    expect(inv?.payback_a).toBeCloseTo(17);
    expect(inv?.fundingRowId).toBe('F01');
  });

  it('caps the eligible cost', () => {
    // C43 24 000–44 000 €, mid 34 000 € > cap 28 000 € → 30 % × 28 000 € = 8 400 €.
    const inv = investment('heatpump-air-45', 'heatPump', 999, 1000, true);
    expect(inv?.cost_min_EUR).toBe(24000);
    expect(inv?.funding_EUR).toBeCloseTo(8400);
    expect(inv?.net_EUR).toBeCloseTo(25600);
  });

  it('no subsidy below the technical minimum, no payback without saving', () => {
    const inv = investment('wall-etics-eps', 'exteriorWall', 10, 0, false);
    expect(inv?.funding_EUR).toBe(0);
    expect(inv?.fundingRowId).toBeUndefined();
    expect(inv?.payback_a).toBeUndefined();
  });

  it('variants without a seeded price have no investment', () => {
    expect(investment('roof-below-rafters-hemp', 'roof', 10, 100, true)).toBeUndefined();
  });
});

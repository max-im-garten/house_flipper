import { describe, expect, it } from 'vitest';
import { area_m2, signedArea_m2 } from './polygon';

const rect10x8 = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 8 },
  { x: 0, y: 8 },
];

describe('polygon area', () => {
  it('computes a 10 × 8 m rectangle', () => {
    expect(area_m2(rect10x8)).toBeCloseTo(80);
  });

  it('is positive counter-clockwise and negative clockwise', () => {
    expect(signedArea_m2(rect10x8)).toBeGreaterThan(0);
    expect(signedArea_m2([...rect10x8].reverse())).toBeLessThan(0);
  });

  it('handles an L-shape', () => {
    const l = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 3 },
      { x: 3, y: 3 },
      { x: 3, y: 6 },
      { x: 0, y: 6 },
    ];
    expect(area_m2(l)).toBeCloseTo(27);
  });
});

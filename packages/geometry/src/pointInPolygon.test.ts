import { describe, expect, it } from 'vitest';
import { pointInPolygon } from './pointInPolygon';

const square = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

describe('pointInPolygon', () => {
  it('detects inside and outside', () => {
    expect(pointInPolygon({ x: 1, y: 1 }, square)).toBe(true);
    expect(pointInPolygon({ x: 3, y: 1 }, square)).toBe(false);
    expect(pointInPolygon({ x: 1, y: -1 }, square)).toBe(false);
  });

  it('handles concave polygons', () => {
    const l = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 4 },
      { x: 0, y: 4 },
    ];
    expect(pointInPolygon({ x: 1, y: 3 }, l)).toBe(true);
    expect(pointInPolygon({ x: 3, y: 3 }, l)).toBe(false);
  });
});

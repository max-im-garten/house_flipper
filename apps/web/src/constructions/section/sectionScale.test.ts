import { describe, expect, it } from 'vitest';
import {
  boundaryXs,
  CHART,
  linear,
  MIN_LAYER_UNITS,
  niceMax,
  stopOffset,
  ticks,
} from './sectionScale';

describe('section chart scales', () => {
  it('splits the drawing width by weight and keeps thin layers visible', () => {
    const xs = boundaryXs([0.015, 0.0002, 0.3]);
    expect(xs).toHaveLength(4);
    expect(xs[0]).toBe(CHART.x0);
    expect(xs[3]).toBeCloseTo(CHART.x1, 9);
    expect((xs[2] ?? 0) - (xs[1] ?? 0)).toBeGreaterThanOrEqual(MIN_LAYER_UNITS * 0.9);
  });

  it('maps linearly, also onto an inverted range', () => {
    const y = linear(-10, 25, 124, 6);
    expect(y(-10)).toBe(124);
    expect(y(25)).toBe(6);
  });

  it('makes ticks and rounds axis maxima', () => {
    expect(ticks(-10, 25, 10)).toEqual([-10, 0, 10, 20]);
    expect(niceMax(2337, 500)).toBe(2500);
    expect(niceMax(0, 500)).toBe(500);
  });

  it('puts gradient stops from the top of the axis', () => {
    expect(stopOffset(25, -10, 25)).toBe(0);
    expect(stopOffset(-10, -10, 25)).toBe(1);
    expect(stopOffset(40, -10, 25)).toBe(0);
  });
});

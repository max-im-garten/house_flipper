import type { Vec2 } from '@hf/model';

/** Height of a wall top above the storey floor at a plan point. */
export type HeightAt = (p: Vec2) => number;

/** Plan azimuth of an outward normal: 0 = north (+y), 90 = east (+x), clockwise. */
export function azimuth_deg(normal: Vec2): number {
  const a = (Math.atan2(normal.x, normal.y) * 180) / Math.PI;
  return (a + 360) % 360;
}

const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/**
 * Area of a vertical face along the plan segment a → b whose top follows `height`. The height is
 * linear between the kinks `breaks` (parameters in 0 … 1), so the trapezoid rule is exact.
 */
export function verticalFaceArea_m2(
  a: Vec2,
  b: Vec2,
  height: HeightAt,
  breaks: readonly number[] = [],
): number {
  const length_m = Math.hypot(b.x - a.x, b.y - a.y);
  const ts = [0, ...breaks.filter((t) => t > 0 && t < 1), 1];
  let area = 0;
  for (let i = 1; i < ts.length; i++) {
    const t0 = ts[i - 1] ?? 0;
    const t1 = ts[i] ?? 1;
    area += ((height(lerp(a, b, t0)) + height(lerp(a, b, t1))) / 2) * (t1 - t0) * length_m;
  }
  return area;
}

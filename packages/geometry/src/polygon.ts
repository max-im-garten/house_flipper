import type { Vec2 } from '@hf/model';

/** Signed polygon area in m² via the shoelace formula; positive for counter-clockwise order. */
export function signedArea_m2(points: readonly Vec2[]): number {
  let sum = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    sum += a.x * b.y - b.x * a.y;
  });
  return sum / 2;
}

/** Absolute polygon area in m². */
export function area_m2(points: readonly Vec2[]): number {
  return Math.abs(signedArea_m2(points));
}

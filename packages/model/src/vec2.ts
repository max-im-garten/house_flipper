/** A 2D point or vector in metres. Plan coordinates: x = east, y = north. */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** Geometric tolerance in metres (0.1 mm) for "same point" and "on segment" decisions. */
export const EPSILON_M = 1e-4;

export const vec = (x: number, y: number): Vec2 => ({ x, y });
export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s });
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;
export const length = (a: Vec2): number => Math.hypot(a.x, a.y);
export const distance = (a: Vec2, b: Vec2): number => length(sub(a, b));
export const samePoint = (a: Vec2, b: Vec2, eps = EPSILON_M): boolean => distance(a, b) <= eps;

/** Parameter t ∈ [0, 1] of the projection of p onto segment ab (clamped). */
export function projectOnSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const ab = sub(b, a);
  const len2 = dot(ab, ab);
  if (len2 === 0) return 0;
  return Math.min(1, Math.max(0, dot(sub(p, a), ab) / len2));
}

/** Point on segment ab at parameter t. */
export const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => add(a, scale(sub(b, a), t));

/** Shortest distance from p to segment ab. */
export const distanceToSegment = (p: Vec2, a: Vec2, b: Vec2): number =>
  distance(p, lerp(a, b, projectOnSegment(p, a, b)));

/**
 * Proper intersection of segments ab and cd, excluding shared endpoints.
 * Returns the parameter on ab and cd, or null if they don't cross. Collinear overlaps return null.
 */
export function segmentIntersection(
  a: Vec2,
  b: Vec2,
  c: Vec2,
  d: Vec2,
): { t: number; u: number; point: Vec2 } | null {
  const r = sub(b, a);
  const s = sub(d, c);
  const denom = cross(r, s);
  if (Math.abs(denom) < 1e-12) return null;
  const ac = sub(c, a);
  const t = cross(ac, s) / denom;
  const u = cross(ac, r) / denom;
  const tolT = EPSILON_M / length(r);
  const tolU = EPSILON_M / length(s);
  if (t < -tolT || t > 1 + tolT || u < -tolU || u > 1 + tolU) return null;
  return { t, u, point: lerp(a, b, t) };
}

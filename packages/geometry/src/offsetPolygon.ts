import { cross, EPSILON_M, samePoint, type Vec2 } from '@hf/model';
import type { Face } from './planarFaces';

const PARALLEL_TOLERANCE = 1e-9;

function direction(a: Vec2, b: Vec2): Vec2 {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/**
 * Offsets a face boundary to the left of its walk direction by half the thickness of each edge
 * (inward for bounded faces, outward for the unbounded face of a component). Consecutive offset
 * lines are intersected (mitre joins). Where they are parallel (collinear continuation, or the
 * tip of a dangling wall) both offset end points are emitted, which yields a flat cap or a
 * thickness step. Approximation: no clipping, so very short walls combined with thick
 * neighbours or extremely sharp angles can produce self-intersecting polygons.
 */
export function offsetFace(face: Face): Vec2[] {
  const { edges } = face;
  const result: Vec2[] = [];
  const push = (p: Vec2): void => {
    const last = result[result.length - 1];
    if (!last || !samePoint(last, p, EPSILON_M / 100)) result.push(p);
  };
  edges.forEach((out, i) => {
    const inn = edges[(i - 1 + edges.length) % edges.length] ?? out;
    const dIn = direction(inn.from, inn.to);
    const dOut = direction(out.from, out.to);
    const hIn = inn.thickness_m / 2;
    const hOut = out.thickness_m / 2;
    const a = { x: out.from.x - dIn.y * hIn, y: out.from.y + dIn.x * hIn };
    const b = { x: out.from.x - dOut.y * hOut, y: out.from.y + dOut.x * hOut };
    const denom = cross(dIn, dOut);
    if (Math.abs(denom) < PARALLEL_TOLERANCE) {
      push(a);
      push(b);
      return;
    }
    const s = cross({ x: b.x - a.x, y: b.y - a.y }, dOut) / denom;
    push({ x: a.x + dIn.x * s, y: a.y + dIn.y * s });
  });
  const first = result[0];
  const last = result[result.length - 1];
  if (first && last && result.length > 1 && samePoint(first, last, EPSILON_M / 100)) result.pop();
  return result;
}

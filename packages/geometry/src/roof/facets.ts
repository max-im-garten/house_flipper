import { type Roof, type Vec2, samePoint, vec } from '@hf/model';
import type { RoofFrame } from './frame';

/** Rectangle of the roof in local coordinates, wall-face box grown by the overhang. */
export function roofRect(roof: Roof, frame: RoofFrame) {
  return {
    s0: frame.s0_m - roof.overhang_m,
    s1: frame.s1_m + roof.overhang_m,
    r0: frame.r0_m - roof.overhang_m,
    r1: frame.r1_m + roof.overhang_m,
  };
}

function dedupe(poly: readonly Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  for (const p of poly) {
    const last = out[out.length - 1];
    if (!last || !samePoint(last, p, 1e-9)) out.push(p);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (out.length > 1 && first && last && samePoint(first, last, 1e-9)) out.pop();
  return out;
}

/** Convex planar roof facets in local (s, r) coordinates (x = s, y = r), counter-clockwise. */
export function roofFacets(roof: Roof, frame: RoofFrame): Vec2[][] {
  const { s0, s1, r0, r1 } = roofRect(roof, frame);
  const c0 = vec(s0, r0);
  const c1 = vec(s1, r0);
  const c2 = vec(s1, r1);
  const c3 = vec(s0, r1);
  if (roof.type === 'flat' || roof.type === 'shed') return [[c0, c1, c2, c3]];
  const rc = (frame.r0_m + frame.r1_m) / 2;
  if (roof.type === 'gable') {
    return [
      [c0, c1, vec(s1, rc), vec(s0, rc)],
      [vec(s0, rc), vec(s1, rc), c2, c3],
    ];
  }
  const half = Math.min(frame.s1_m - frame.s0_m, frame.r1_m - frame.r0_m) / 2;
  const p1 = vec(frame.s0_m + half, rc);
  const p2 = vec(frame.s1_m - half, rc);
  return [
    dedupe([c0, c1, p2, p1]),
    dedupe([c1, c2, p2]),
    dedupe([c2, c3, p1, p2]),
    dedupe([c3, c0, p1]),
  ];
}

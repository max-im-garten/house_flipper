import { type Vec2, add, dot, scale, vec } from '@hf/model';

/**
 * Roof-local frame: s runs along the ridge (or eaves line), r across it, both in metres.
 * The bounding box of the footprint in (s, r) is [s0, s1] x [r0, r1] (outer wall faces).
 */
export interface RoofFrame {
  readonly s0_m: number;
  readonly s1_m: number;
  readonly r0_m: number;
  readonly r1_m: number;
  toLocal(p: Vec2): Vec2;
  toWorld(s_m: number, r_m: number): Vec2;
}

function extent(points: readonly Vec2[], axis: Vec2): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = dot(p, axis);
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  return [min, max];
}

/**
 * Frame aligned with the ridge angle. With `ridgeAlongLongSide` (hip roofs) the s axis is
 * turned by 90 degrees if the footprint is longer across the ridge angle than along it.
 */
export function buildFrame(
  footprint: readonly Vec2[],
  ridgeAngle_deg: number,
  ridgeAlongLongSide: boolean,
): RoofFrame {
  if (footprint.length < 3) throw new Error('roofGeometry: footprint needs at least 3 points');
  const rad = (ridgeAngle_deg * Math.PI) / 180;
  const u = vec(Math.cos(rad), Math.sin(rad));
  const v = vec(-Math.sin(rad), Math.cos(rad));
  const [u0, u1] = extent(footprint, u);
  const [v0, v1] = extent(footprint, v);
  const swap = ridgeAlongLongSide && v1 - v0 > u1 - u0;
  // rotating by +90 degrees keeps the handedness: (s, r) = (v, -u)
  const sx = swap ? v : u;
  const ry = swap ? scale(u, -1) : v;
  const [s0_m, s1_m] = extent(footprint, sx);
  const [r0_m, r1_m] = extent(footprint, ry);
  return {
    s0_m,
    s1_m,
    r0_m,
    r1_m,
    toLocal: (p) => vec(dot(p, sx), dot(p, ry)),
    toWorld: (s, r) => add(scale(sx, s), scale(ry, r)),
  };
}

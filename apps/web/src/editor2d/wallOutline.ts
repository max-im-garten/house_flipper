import {
  add,
  length,
  scale,
  sub,
  type CornerId,
  type Storey,
  type Vec2,
  type Wall,
} from '@hf/model';

/** Largest thickness among the other walls meeting at a corner (0 for a free end). */
function joinThickness(storey: Storey, wall: Wall, cornerId: CornerId): number {
  let max = 0;
  for (const w of Object.values(storey.walls)) {
    if (w.id !== wall.id && (w.startId === cornerId || w.endId === cornerId)) {
      max = Math.max(max, w.thickness_m);
    }
  }
  return max;
}

/**
 * Plan outline of a wall as a rectangle around its centre line. At joints the wall is extended
 * by half the thickness of the joining wall so that L-corners close without a notch.
 * Overlaps at joints are invisible because all walls share one fill.
 * TODO(stage-2): proper mitred joints shared with the 3D mesh generation.
 */
export function wallOutline(storey: Storey, wall: Wall): Vec2[] | undefined {
  const a = storey.corners[wall.startId];
  const b = storey.corners[wall.endId];
  if (!a || !b) return undefined;
  const ab = sub(b, a);
  const len = length(ab);
  if (len === 0) return undefined;
  const dir = scale(ab, 1 / len);
  const normal = { x: -dir.y, y: dir.x };
  const start = sub(a, scale(dir, joinThickness(storey, wall, wall.startId) / 2));
  const end = add(b, scale(dir, joinThickness(storey, wall, wall.endId) / 2));
  const half = scale(normal, wall.thickness_m / 2);
  return [sub(start, half), sub(end, half), add(end, half), add(start, half)];
}

export function wallLength_m(storey: Storey, wall: Wall): number {
  const a = storey.corners[wall.startId];
  const b = storey.corners[wall.endId];
  return a && b ? length(sub(b, a)) : 0;
}

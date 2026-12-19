import {
  addOpening,
  distance,
  distanceToSegment,
  projectOnSegment,
  type OpeningKind,
  type Storey,
  type Vec2,
  type WallId,
  wallLeft_m,
  wallRight_m,
} from '@hf/model';
import { useProjectStore } from '../state/projectStore';

export interface WallTarget {
  readonly wallId: WallId;
  /** Distance from the wall's start corner to the pointer's projection on the centre line. */
  readonly center_m: number;
}

/** The wall under the pointer (within its drawn thickness plus tolerance) and the position along it. */
export function wallTargetAt(storey: Storey, p: Vec2, tolerance_m: number): WallTarget | undefined {
  let best: { d: number; target: WallTarget } | undefined;
  for (const w of Object.values(storey.walls)) {
    const a = storey.corners[w.startId];
    const b = storey.corners[w.endId];
    if (!a || !b) continue;
    const d = distanceToSegment(p, a, b);
    if (d > tolerance_m + Math.max(wallLeft_m(w), wallRight_m(w)) || (best && d >= best.d))
      continue;
    best = { d, target: { wallId: w.id, center_m: projectOnSegment(p, a, b) * distance(a, b) } };
  }
  return best?.target;
}

/** Position along `wallId` for pointer p (used while dragging an opening along its wall). */
export function centerOnWall(storey: Storey, wallId: WallId, p: Vec2): number | undefined {
  const wall = storey.walls[wallId];
  const a = wall && storey.corners[wall.startId];
  const b = wall && storey.corners[wall.endId];
  return a && b ? projectOnSegment(p, a, b) * distance(a, b) : undefined;
}

/** Places a window or door of default size at the pointer. Returns false if it doesn't fit there. */
export function placeOpening(kind: OpeningKind, target: WallTarget): boolean {
  let placed = false;
  useProjectStore.getState().applyToStorey((s) => {
    const r = addOpening(s, target.wallId, kind, target.center_m);
    placed = r.id !== undefined;
    return r.storey;
  });
  return placed;
}

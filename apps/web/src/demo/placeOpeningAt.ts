import {
  addOpening,
  distance,
  distanceToSegment,
  updateOpening,
  type OpeningKind,
  type Storey,
  type Vec2,
} from '@hf/model';

export interface OpeningSize {
  readonly width_m: number;
  readonly height_m: number;
  readonly sill_m: number;
}

const ON_WALL_TOLERANCE_M = 1e-3;

/**
 * Places an opening centred at plan point `at`, which must lie on a wall's centre line.
 * Throws if no wall passes through it or the opening doesn't fit (a bug in the plan data).
 */
export function placeOpeningAt(
  storey: Storey,
  at: Vec2,
  kind: OpeningKind,
  size?: OpeningSize,
): Storey {
  for (const wall of Object.values(storey.walls)) {
    const a = storey.corners[wall.startId];
    const b = storey.corners[wall.endId];
    if (!a || !b || distanceToSegment(at, a, b) > ON_WALL_TOLERANCE_M) continue;
    const added = addOpening(storey, wall.id, kind, distance(a, at));
    if (!added.id) break;
    if (!size) return added.storey;
    const sized = updateOpening(added.storey, added.id, size);
    if (sized === added.storey) break;
    return sized;
  }
  throw new Error(`No room for a ${kind} at (${at.x}, ${at.y})`);
}

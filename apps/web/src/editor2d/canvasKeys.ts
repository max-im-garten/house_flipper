import type { DetectedRoom } from '@hf/geometry';
import { moveCorner, updateOpening, type OpeningId, type Storey, type Vec2 } from '@hf/model';
import type { Selection } from '../state/projectStore';

/** Arrow-key nudge: 1 cm, or 10 cm with Shift. */
export const NUDGE_M = 0.01;
export const NUDGE_SHIFT_M = 0.1;

/** Plan direction of an arrow key; the plan's y axis points up the screen. */
export const ARROW_DIRECTIONS: Readonly<Record<string, Vec2>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
};

/** An opening only moves along its wall: only arrows within 60° of the wall count. */
const ALONG_WALL_MIN_COS = 0.5;

const shifted = (p: Vec2, d: Vec2, step_m: number): Vec2 => ({
  x: p.x + d.x * step_m,
  y: p.y + d.y * step_m,
});

function nudgeOpening(storey: Storey, id: OpeningId, d: Vec2, step_m: number): Storey | undefined {
  const opening = storey.openings[id];
  const wall = opening && storey.walls[opening.wallId];
  const a = wall && storey.corners[wall.startId];
  const b = wall && storey.corners[wall.endId];
  if (!opening || !a || !b) return undefined;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len === 0) return undefined;
  const along = ((b.x - a.x) * d.x + (b.y - a.y) * d.y) / len;
  if (Math.abs(along) < ALONG_WALL_MIN_COS) return undefined;
  const center_m = opening.center_m + Math.sign(along) * step_m;
  return updateOpening(storey, opening.id, { center_m });
}

/**
 * Moves the selected corner, wall (both its corners) or opening (along its wall) by one step.
 * Returns undefined when the selection can't move that way.
 */
export function nudgeSelection(
  storey: Storey,
  selection: Selection,
  d: Vec2,
  step_m: number,
): Storey | undefined {
  if (selection?.kind === 'corner') {
    const c = storey.corners[selection.id];
    return c && moveCorner(storey, c.id, shifted(c, d, step_m));
  }
  if (selection?.kind === 'wall') {
    const wall = storey.walls[selection.id];
    const a = wall && storey.corners[wall.startId];
    const b = wall && storey.corners[wall.endId];
    if (!a || !b) return undefined;
    return moveCorner(moveCorner(storey, a.id, shifted(a, d, step_m)), b.id, shifted(b, d, step_m));
  }
  if (selection?.kind === 'opening') return nudgeOpening(storey, selection.id, d, step_m);
  return undefined;
}

/** Everything Tab steps through on the plan: rooms first, then walls, then openings. */
export function tabTargets(
  storey: Storey,
  rooms: readonly DetectedRoom[],
): readonly NonNullable<Selection>[] {
  return [
    ...rooms.map((r) => ({ kind: 'room' as const, key: r.key, metaId: r.metaId })),
    ...Object.values(storey.walls).map((w) => ({ kind: 'wall' as const, id: w.id })),
    ...Object.values(storey.openings).map((o) => ({ kind: 'opening' as const, id: o.id })),
  ];
}

const sameTarget = (a: Selection, b: NonNullable<Selection>): boolean =>
  a?.kind === b.kind &&
  (a.kind === 'room' ? b.kind === 'room' && a.key === b.key : 'id' in b && a.id === b.id);

/**
 * The next (or previous) Tab target after the current selection. Returns null past either end,
 * so Tab can leave the plan instead of trapping keyboard focus.
 */
export function nextTarget(
  targets: readonly NonNullable<Selection>[],
  current: Selection,
  backwards: boolean,
): NonNullable<Selection> | null {
  const at = current ? targets.findIndex((t) => sameTarget(current, t)) : -1;
  const next = at === -1 ? (backwards ? targets.length - 1 : 0) : at + (backwards ? -1 : 1);
  return targets[next] ?? null;
}

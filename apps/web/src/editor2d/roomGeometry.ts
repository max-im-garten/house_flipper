import {
  addWall,
  DEFAULT_WALL_THICKNESS_M,
  sideWidths,
  stackOf,
  wallLeft_m,
  wallRight_m,
  type Project,
  type Storey,
  type Vec2,
  type Wall,
  type WallKind,
} from '@hf/model';
import { parseLength_m } from './lengthInput';

/** An existing wall line closer than this to a room edge is taken as that side of the room. */
const ON_LINE_M = 0.01;

export interface RoomSize {
  readonly width_m: number;
  readonly depth_m: number;
}

/** Parses "4,5 x 3,2", "4.5*3.2", "450 × 320 cm" or "4,5 3,2" (clear inner width × depth). */
export function parseRoomSize(text: string): RoomSize | undefined {
  const unit = /\s*(mm|cm|m)\s*$/i.exec(text)?.[1] ?? '';
  const body = text.replace(/\s*(mm|cm|m)\s*$/i, '');
  const parts = body.trim().split(/\s*[x×*]\s*|\s+/i);
  if (parts.length !== 2) return undefined;
  const [w, d] = parts.map((p) => parseLength_m(`${p}${unit}`));
  return w && d ? { width_m: w, depth_m: d } : undefined;
}

/** Width of a new wall of this kind on its side A (towards the room), from the default construction. */
export function newWallSideA_m(project: Project, kind: WallKind): number {
  const id = project.defaultConstructions[kind === 'exterior' ? 'exteriorWall' : 'interiorWall'];
  const c = id === undefined ? undefined : project.constructions[id];
  if (c && c.layers.length > 0) return sideWidths(stackOf(c)).a_m;
  return kind === 'exterior' ? 0 : DEFAULT_WALL_THICKNESS_M.interior / 2;
}

/** Width of `wall` on the side its left normal points to if `towards` · leftNormal > 0. */
function widthTowards(storey: Storey, wall: Wall, towards: Vec2): number {
  const a = storey.corners[wall.startId];
  const b = storey.corners[wall.endId];
  if (!a || !b) return 0;
  const left = { x: -(b.y - a.y), y: b.x - a.x };
  return left.x * towards.x + left.y * towards.y > 0 ? wallLeft_m(wall) : wallRight_m(wall);
}

/** Existing wall lying along the axis-parallel line `coord` (x = coord or y = coord) near [lo, hi]. */
function wallOnLine(storey: Storey, axis: 'x' | 'y', coord: number, lo: number, hi: number) {
  const other = axis === 'x' ? 'y' : 'x';
  return Object.values(storey.walls).find((w) => {
    const a = storey.corners[w.startId];
    const b = storey.corners[w.endId];
    if (!a || !b) return false;
    if (Math.abs(a[axis] - coord) > ON_LINE_M || Math.abs(b[axis] - coord) > ON_LINE_M)
      return false;
    const [p, q] = a[other] < b[other] ? [a[other], b[other]] : [b[other], a[other]];
    return q > lo + ON_LINE_M && p < hi - ON_LINE_M;
  });
}

export interface RoomPlan {
  /** Clear inner rectangle (counter-clockwise from the lower-left corner). */
  readonly inner: readonly Vec2[];
  /** Drawn lines of the four walls, counter-clockwise, so the room lies left of each wall. */
  readonly loop: readonly Vec2[];
}

/**
 * Plans a rectangular room whose clear inside is exactly width × depth, with its lower-left
 * corner at `p`. If `p` lies on existing walls to the left or below, those walls form that side
 * and the inside starts at their face; otherwise `p` is the inner corner and new walls are
 * placed outside it by their room-side width.
 */
export function planRoom(
  project: Project,
  storey: Storey,
  p: Vec2,
  size: RoomSize,
  kind: WallKind,
): RoomPlan {
  const a_m = newWallSideA_m(project, kind);
  const leftWall = wallOnLine(storey, 'x', p.x, p.y, p.y + size.depth_m);
  const bottomWall = wallOnLine(storey, 'y', p.y, p.x, p.x + size.width_m);
  const x0 = leftWall ? p.x + widthTowards(storey, leftWall, { x: 1, y: 0 }) : p.x;
  const y0 = bottomWall ? p.y + widthTowards(storey, bottomWall, { x: 0, y: 1 }) : p.y;
  const x1 = x0 + size.width_m;
  const y1 = y0 + size.depth_m;
  const lineLeft = leftWall ? p.x : x0 - a_m;
  const lineBottom = bottomWall ? p.y : y0 - a_m;
  const inner = [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
  const loop = [
    { x: lineLeft, y: lineBottom },
    { x: x1 + a_m, y: lineBottom },
    { x: x1 + a_m, y: y1 + a_m },
    { x: lineLeft, y: y1 + a_m },
  ];
  return { inner, loop };
}

/** Adds the room's walls (sides on existing walls are reused, overlaps are split by addWall). */
export function addRoom(
  project: Project,
  storey: Storey,
  p: Vec2,
  size: RoomSize,
  kind: WallKind,
): { readonly storey: Storey; readonly plan: RoomPlan } {
  const plan = planRoom(project, storey, p, size, kind);
  const props = { kind, thickness_m: DEFAULT_WALL_THICKNESS_M[kind] };
  let next = storey;
  plan.loop.forEach((a, i) => {
    const b = plan.loop[(i + 1) % plan.loop.length] ?? a;
    next = addWall(next, a, b, props).storey;
  });
  return { storey: next, plan };
}

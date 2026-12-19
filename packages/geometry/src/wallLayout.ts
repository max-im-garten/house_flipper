import {
  constructionThickness_m,
  resolveConstruction,
  samePoint,
  sideWidths,
  stackOf,
  type Project,
  type Storey,
  type Wall,
  type WallId,
} from '@hf/model';
import { enumerateFaces } from './planarFaces';

/** Differences below this are not written back (keeps object identity, no undo noise). */
const TOLERANCE_M = 5e-4;
const MIN_ROOM_AREA_M2 = 1e-9;

type InsideSide = 'left' | 'right' | undefined;

/**
 * Which side of each wall faces a room (a bounded face of the wall graph). Undefined when both
 * or neither side do, e.g. while an exterior chain is still open.
 */
export function roomSides(storey: Storey): Map<WallId, InsideSide> {
  const bounded = new Map<WallId, { left: boolean; right: boolean }>();
  for (const face of enumerateFaces(storey)) {
    const isRoom = face.signedArea_m2 > MIN_ROOM_AREA_M2;
    for (const e of face.edges) {
      const wall = storey.walls[e.wallId];
      const start = wall && storey.corners[wall.startId];
      if (!start) continue;
      const entry = bounded.get(e.wallId) ?? { left: false, right: false };
      // Faces lie left of their edges: an edge walked start → end has the face on the wall's left.
      if (samePoint(e.from, start)) entry.left ||= isRoom;
      else entry.right ||= isRoom;
      bounded.set(e.wallId, entry);
    }
  }
  const result = new Map<WallId, InsideSide>();
  for (const [id, b] of bounded) {
    result.set(id, b.left === b.right ? undefined : b.left ? 'left' : 'right');
  }
  return result;
}

/** Thickness and width left of the drawn line for one wall. */
function layoutOf(project: Project, wall: Wall, inside: InsideSide) {
  const c = resolveConstruction(project, { type: 'wall', wall });
  const total = c ? constructionThickness_m(c) : 0;
  const thickness_m = total > 0 ? total : wall.thickness_m;
  const sideA_m =
    c && total > 0 ? sideWidths(stackOf(c)).a_m : wall.kind === 'exterior' ? 0 : thickness_m / 2;
  if (wall.kind === 'interior') {
    return { thickness_m, left_m: wall.flipSides ? thickness_m - sideA_m : sideA_m };
  }
  // Exterior: side A (the first layer) faces the room; centred until the room side is known.
  if (inside === undefined) return { thickness_m, left_m: thickness_m / 2 };
  return { thickness_m, left_m: inside === 'left' ? sideA_m : thickness_m - sideA_m };
}

const differs = (a: number | undefined, b: number) =>
  a === undefined || Math.abs(a - b) > TOLERANCE_M;

function syncStorey(project: Project, storey: Storey): Storey {
  const sides = roomSides(storey);
  let walls: Record<WallId, Wall> | undefined;
  for (const wall of Object.values(storey.walls)) {
    const next = layoutOf(project, wall, sides.get(wall.id));
    if (!differs(wall.left_m, next.left_m) && !differs(wall.thickness_m, next.thickness_m))
      continue;
    walls ??= { ...storey.walls };
    walls[wall.id] = { ...wall, ...next };
  }
  return walls ? { ...storey, walls } : storey;
}

/**
 * Derives every wall's thickness (from its construction) and its side widths around the drawn
 * line (from the construction's reference line and the room side). Unchanged storeys and the
 * project keep their identity.
 */
export function syncWallLayout(project: Project): Project {
  let changed = false;
  const storeys = project.storeys.map((s) => {
    const next = syncStorey(project, s);
    changed ||= next !== s;
    return next;
  });
  return changed ? { ...project, storeys } : project;
}

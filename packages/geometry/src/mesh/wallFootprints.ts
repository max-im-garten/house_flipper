import {
  cross,
  dot,
  length,
  sub,
  type CornerId,
  type Storey,
  type Vec2,
  type WallId,
} from '@hf/model';

/** Mitre joints longer than this multiple of the wall thickness fall back to square ends. */
const MITRE_LIMIT_FACTOR = 3;
const PARALLEL_TOLERANCE = 1e-6;

/** One wall as seen from one of its corners: direction pointing away from the corner. */
interface Incident {
  readonly wallId: WallId;
  readonly dir: Vec2;
  readonly half_m: number;
  readonly angle: number;
}

/** The two side vertices of a wall at a corner; "left" is the counter-clockwise side seen from the corner. */
interface Sides {
  left: Vec2;
  right: Vec2;
}

const leftNormal = (d: Vec2): Vec2 => ({ x: -d.y, y: d.x });

function incidentWalls(storey: Storey): Map<CornerId, Incident[]> {
  const result = new Map<CornerId, Incident[]>();
  const add = (cornerId: CornerId, wallId: WallId, half_m: number, to: Vec2, from: Vec2): void => {
    const v = sub(to, from);
    const len = length(v);
    if (len === 0) return;
    const dir = { x: v.x / len, y: v.y / len };
    const list = result.get(cornerId) ?? [];
    list.push({ wallId, dir, half_m, angle: Math.atan2(dir.y, dir.x) });
    result.set(cornerId, list);
  };
  for (const wall of Object.values(storey.walls)) {
    const a = storey.corners[wall.startId];
    const b = storey.corners[wall.endId];
    if (!a || !b) continue;
    add(wall.startId, wall.id, wall.thickness_m / 2, b, a);
    add(wall.endId, wall.id, wall.thickness_m / 2, a, b);
  }
  for (const list of result.values()) list.sort((p, q) => p.angle - q.angle);
  return result;
}

function squareSides(corner: Vec2, w: Incident): Sides {
  const n = leftNormal(w.dir);
  return {
    left: { x: corner.x + n.x * w.half_m, y: corner.y + n.y * w.half_m },
    right: { x: corner.x - n.x * w.half_m, y: corner.y - n.y * w.half_m },
  };
}

/** Intersection of the left side line of `a` with the right side line of `b`, or null if unusable. */
function mitre(corner: Vec2, a: Incident, b: Incident): Vec2 | null {
  const denom = cross(a.dir, b.dir);
  if (Math.abs(denom) < PARALLEL_TOLERANCE) return null;
  const p = squareSides(corner, a).left;
  const q = squareSides(corner, b).right;
  const s = cross(sub(q, p), b.dir) / denom;
  const joint = { x: p.x + a.dir.x * s, y: p.y + a.dir.y * s };
  const limit = MITRE_LIMIT_FACTOR * 2 * Math.max(a.half_m, b.half_m);
  return length(sub(joint, corner)) > limit ? null : joint;
}

/** Index set of the thickest pair of opposite collinear walls at a corner with 3 or more walls. */
function throughPair(items: readonly Incident[]): Set<number> {
  const result = new Set<number>();
  let bestThickness_m = -1;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (!a || !b) continue;
      const collinear = Math.abs(cross(a.dir, b.dir)) < PARALLEL_TOLERANCE && dot(a.dir, b.dir) < 0;
      if (!collinear || a.half_m + b.half_m <= bestThickness_m) continue;
      bestThickness_m = a.half_m + b.half_m;
      result.clear();
      result.add(i).add(j);
    }
  }
  return result;
}

function cornerSides(corner: Vec2, items: readonly Incident[]): Map<WallId, Sides> {
  const sides = new Map<WallId, Sides>(items.map((w) => [w.wallId, squareSides(corner, w)]));
  if (items.length < 2) return sides;
  const through = items.length >= 3 ? throughPair(items) : new Set<number>();
  items.forEach((a, i) => {
    const b = items[(i + 1) % items.length];
    const sa = sides.get(a.wallId);
    const sb = b && sides.get(b.wallId);
    if (!b || !sa || !sb) return;
    const joint = mitre(corner, a, b);
    if (!joint) return;
    if (!through.has(i)) sa.left = joint;
    if (!through.has((i + 1) % items.length)) sb.right = joint;
  });
  return sides;
}

/**
 * Plan polygon of every wall with mitred joints, counter-clockwise, as
 * [start-right, end-right, end-left, start-left] (left/right looking from start to end).
 * Walls around a corner are sorted by angle and consecutive walls share the intersection of their
 * adjacent side lines. At a T-junction the through walls keep square ends and the stem ends at
 * their face. Parallel lines and joints longer than 3 x thickness fall back to square ends.
 */
export function wallFootprints(storey: Storey): Map<WallId, Vec2[]> {
  const incident = incidentWalls(storey);
  const atCorner = new Map<CornerId, Map<WallId, Sides>>();
  for (const [cornerId, items] of incident) {
    const corner = storey.corners[cornerId];
    if (corner) atCorner.set(cornerId, cornerSides(corner, items));
  }
  const result = new Map<WallId, Vec2[]>();
  for (const wall of Object.values(storey.walls)) {
    const start = atCorner.get(wall.startId)?.get(wall.id);
    const end = atCorner.get(wall.endId)?.get(wall.id);
    if (start && end) result.set(wall.id, [start.right, end.left, end.right, start.left]);
  }
  return result;
}

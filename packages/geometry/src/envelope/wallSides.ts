import { cross, samePoint, type Storey, type Vec2, type WallId } from '@hf/model';
import { wallFootprints } from '../mesh/wallFootprints';
import { enumerateFaces, type Face, type FaceEdge } from '../planarFaces';
import { roomKeyOf } from '../rooms';

/** One wall as seen from a room: its clear (inner) face segment. */
export interface RoomWallSide {
  readonly wallId: WallId;
  readonly roomKey: string;
  readonly inner: readonly [Vec2, Vec2];
}

/** The outer face of a wall that bounds exactly one room (part of the building envelope). */
export interface OuterWallFace {
  readonly wallId: WallId;
  readonly roomKey: string;
  readonly outer: readonly [Vec2, Vec2];
  /** Plan normal pointing away from the building. */
  readonly outwardNormal: Vec2;
}

const MIN_FACE_AREA_M2 = 1e-9;

const unit = (e: FaceEdge): Vec2 => {
  const dx = e.to.x - e.from.x;
  const dy = e.to.y - e.from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
};

/** Edge line moved to the room side (faces keep the room on the left of every edge). */
function offsetLine(e: FaceEdge): { p: Vec2; d: Vec2 } {
  const d = unit(e);
  const h = e.thickness_m / 2;
  return { p: { x: e.from.x - d.y * h, y: e.from.y + d.x * h }, d };
}

function intersect(a: { p: Vec2; d: Vec2 }, b: { p: Vec2; d: Vec2 }, fallback: Vec2): Vec2 {
  const denom = cross(a.d, b.d);
  if (Math.abs(denom) < 1e-9) return fallback;
  const s = cross({ x: b.p.x - a.p.x, y: b.p.y - a.p.y }, b.d) / denom;
  return { x: a.p.x + a.d.x * s, y: a.p.y + a.d.y * s };
}

function innerSides(face: Face): RoomWallSide[] {
  const key = roomKeyOf(face.edges.map((e) => e.wallId));
  const n = face.edges.length;
  return face.edges.flatMap((e, i) => {
    const prev = face.edges[(i - 1 + n) % n];
    const next = face.edges[(i + 1) % n];
    if (!prev || !next) return [];
    const line = offsetLine(e);
    const end = { x: line.p.x + (e.to.x - e.from.x), y: line.p.y + (e.to.y - e.from.y) };
    const a = intersect(offsetLine(prev), line, line.p);
    const b = intersect(line, offsetLine(next), end);
    return [{ wallId: e.wallId, roomKey: key, inner: [a, b] as const }];
  });
}

function outerFace(storey: Storey, edge: FaceEdge, key: string, quad: readonly Vec2[]) {
  const wall = storey.walls[edge.wallId];
  const start = wall && storey.corners[wall.startId];
  const [startRight, endRight, endLeft, startLeft] = quad;
  if (!start || !startRight || !endRight || !endLeft || !startLeft) return undefined;
  const sameDirection = samePoint(edge.from, start);
  const d = unit(edge);
  return {
    wallId: edge.wallId,
    roomKey: key,
    // The room is left of the edge, so the outside is the wall side to the right of it.
    outer: sameDirection ? ([startRight, endRight] as const) : ([startLeft, endLeft] as const),
    outwardNormal: { x: d.y, y: -d.x },
  };
}

/** Inner faces of every room wall, and outer faces of the walls that bound only one room. */
export function wallSides(storey: Storey): { inner: RoomWallSide[]; outer: OuterWallFace[] } {
  const rooms = enumerateFaces(storey).filter((f) => f.signedArea_m2 > MIN_FACE_AREA_M2);
  const inner = rooms.flatMap(innerSides);
  const count = new Map<WallId, number>();
  for (const side of inner) count.set(side.wallId, (count.get(side.wallId) ?? 0) + 1);
  const quads = wallFootprints(storey);
  const outer: OuterWallFace[] = [];
  for (const face of rooms) {
    const key = roomKeyOf(face.edges.map((e) => e.wallId));
    for (const edge of face.edges) {
      const quad = quads.get(edge.wallId);
      const o = count.get(edge.wallId) === 1 && quad && outerFace(storey, edge, key, quad);
      if (o) outer.push(o);
    }
  }
  return { inner, outer };
}

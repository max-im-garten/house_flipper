import type { RoomMetaId, Storey, Vec2, WallId } from '@hf/model';
import { findLabelPoint } from './labelPoint';
import { offsetFace } from './offsetPolygon';
import { enumerateFaces, type Face } from './planarFaces';
import { pointInPolygon } from './pointInPolygon';
import { area_m2, signedArea_m2 } from './polygon';

export interface DetectedRoom {
  /** Stable key: sorted boundary wall IDs joined with '|'. Unchanged by edits elsewhere in the plan. */
  readonly key: string;
  /** Boundary walls in traversal order. */
  readonly wallIds: readonly WallId[];
  /** Polygon of the drawn wall lines, counter-clockwise. */
  readonly centerline: readonly Vec2[];
  /** Net (clear) floor polygon: drawn lines offset by each wall's width on the room side, CCW. */
  readonly inner: readonly Vec2[];
  /** Outer footprint polygons (drawn lines offset outward by the wall widths, CCW) of free-standing parts inside the room. */
  readonly holes: readonly (readonly Vec2[])[];
  /** Area of the drawn-line polygon minus the drawn-line areas of holes. */
  readonly grossArea_m2: number;
  /** Inner area minus hole footprint areas. */
  readonly netArea_m2: number;
  /** Perimeter of `inner`. */
  readonly netPerimeter_m: number;
  /** A point inside the net polygon and outside holes, for labels. */
  readonly labelPoint: Vec2;
  /** First RoomMeta (by id order) whose anchor lies inside the room, if any. */
  readonly metaId: RoomMetaId | undefined;
}

/** Faces at or below this centre-line area are the unbounded face of a component. */
const MIN_ROOM_AREA_M2 = 1e-9;

/** Room key from its boundary wall IDs (see DetectedRoom.key). */
export const roomKeyOf = (wallIds: readonly WallId[]): string =>
  [...new Set(wallIds)].sort().join('|');

const ccw = (points: readonly Vec2[]): Vec2[] =>
  signedArea_m2(points) < 0 ? [...points].reverse() : [...points];

function perimeter_m(points: readonly Vec2[]): number {
  return points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    return sum + Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);
}

/** A free-standing component's outer boundary, as seen from the room that contains it. */
interface Island {
  readonly centerline: readonly Vec2[];
  readonly footprint: readonly Vec2[];
  readonly probe: Vec2;
}

function islandOf(outerFace: Face): Island {
  return {
    centerline: ccw(outerFace.points),
    footprint: ccw(offsetFace(outerFace)),
    probe: outerFace.points[0] ?? { x: 0, y: 0 },
  };
}

/** Maps each room face index to the islands (other components) directly inside it. */
function assignIslands(rooms: readonly Face[], outerFaces: readonly Face[]): Map<Face, Island[]> {
  const result = new Map<Face, Island[]>();
  for (const outer of outerFaces) {
    const island = islandOf(outer);
    let host: Face | undefined;
    for (const room of rooms) {
      if (room.componentKey === outer.componentKey) continue;
      if (!pointInPolygon(island.probe, room.points)) continue;
      if (!host || room.signedArea_m2 < host.signedArea_m2) host = room;
    }
    if (host) result.set(host, [...(result.get(host) ?? []), island]);
  }
  return result;
}

function metaFor(storey: Storey, inner: readonly Vec2[], holes: readonly (readonly Vec2[])[]) {
  const ids = Object.keys(storey.rooms).sort() as RoomMetaId[];
  return ids.find((id) => {
    const anchor = storey.rooms[id]?.anchor;
    return (
      !!anchor && pointInPolygon(anchor, inner) && !holes.some((h) => pointInPolygon(anchor, h))
    );
  });
}

function buildRoom(storey: Storey, face: Face, islands: readonly Island[]): DetectedRoom {
  const inner = offsetFace(face);
  const holes = islands.map((i) => [...i.footprint]);
  const wallIds = face.edges.map((e) => e.wallId);
  const sum = (polys: readonly (readonly Vec2[])[]): number =>
    polys.reduce((s, p) => s + area_m2(p), 0);
  return {
    key: roomKeyOf(wallIds),
    wallIds,
    centerline: [...face.points],
    inner,
    holes,
    grossArea_m2: face.signedArea_m2 - sum(islands.map((i) => i.centerline)),
    netArea_m2: area_m2(inner) - sum(holes),
    netPerimeter_m: perimeter_m(inner),
    labelPoint: findLabelPoint(inner, holes),
    metaId: metaFor(storey, inner, holes),
  };
}

/**
 * Detects all enclosed rooms of a storey from its wall graph (planar face enumeration; every
 * bounded face is a room). Free-standing components inside a room become its holes.
 */
export function detectRooms(storey: Storey): DetectedRoom[] {
  const faces = enumerateFaces(storey);
  const rooms = faces.filter((f) => f.signedArea_m2 > MIN_ROOM_AREA_M2);
  const outerFaces = faces.filter((f) => f.signedArea_m2 <= MIN_ROOM_AREA_M2);
  const islands = assignIslands(rooms, outerFaces);
  return rooms.map((face) => buildRoom(storey, face, islands.get(face) ?? []));
}

/** The room whose net floor contains p (inside `inner`, outside holes); smallest if nested. */
export function roomAt(rooms: readonly DetectedRoom[], p: Vec2): DetectedRoom | undefined {
  return rooms
    .filter((r) => pointInPolygon(p, r.inner) && !r.holes.some((h) => pointInPolygon(p, h)))
    .sort((a, b) => a.netArea_m2 - b.netArea_m2)[0];
}

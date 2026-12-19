import {
  wallLeft_m,
  wallRight_m,
  type CornerId,
  type Storey,
  type Vec2,
  type WallId,
} from '@hf/model';

/** A directed wall side of a face boundary. */
export interface FaceEdge {
  readonly wallId: WallId;
  readonly from: Vec2;
  readonly to: Vec2;
  /** Width of the wall on this edge's left side, i.e. towards the face. */
  readonly side_m: number;
}

/** One face of the planar wall graph, walked with the face on the left of every edge. */
export interface Face {
  readonly edges: readonly FaceEdge[];
  /** Centre-line polygon (start points of the edges). */
  readonly points: readonly Vec2[];
  /** Positive for bounded faces (CCW); <= 0 for the unbounded face of a connected component. */
  readonly signedArea_m2: number;
  /** Corner IDs of the connected component this face belongs to (as a stable representative). */
  readonly componentKey: CornerId;
}

interface HalfEdge extends FaceEdge {
  readonly fromId: CornerId;
  readonly toId: CornerId;
  readonly angle: number;
  twin: number;
}

function buildHalfEdges(storey: Storey): HalfEdge[] {
  const result: HalfEdge[] = [];
  for (const wall of Object.values(storey.walls)) {
    const a = storey.corners[wall.startId];
    const b = storey.corners[wall.endId];
    if (!a || !b || (a.x === b.x && a.y === b.y)) continue;
    const base = { wallId: wall.id };
    const i = result.length;
    result.push({
      ...base,
      side_m: wallLeft_m(wall),
      from: a,
      to: b,
      fromId: a.id,
      toId: b.id,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      twin: i + 1,
    });
    result.push({
      ...base,
      side_m: wallRight_m(wall),
      from: b,
      to: a,
      fromId: b.id,
      toId: a.id,
      angle: Math.atan2(a.y - b.y, a.x - b.x),
      twin: i,
    });
  }
  return result;
}

function outgoingByCorner(halfEdges: readonly HalfEdge[]): Map<CornerId, number[]> {
  const map = new Map<CornerId, number[]>();
  halfEdges.forEach((h, i) => {
    const list = map.get(h.fromId) ?? [];
    list.push(i);
    map.set(h.fromId, list);
  });
  for (const list of map.values()) {
    list.sort((p, q) => (halfEdges[p]?.angle ?? 0) - (halfEdges[q]?.angle ?? 0));
  }
  return map;
}

function signedArea(points: readonly Vec2[]): number {
  let sum = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    sum += a.x * b.y - b.x * a.y;
  });
  return sum / 2;
}

/** Union-find over corners; returns a representative corner ID for each corner. */
function componentRepresentatives(halfEdges: readonly HalfEdge[]): Map<CornerId, CornerId> {
  const parent = new Map<CornerId, CornerId>();
  const find = (id: CornerId): CornerId => {
    let root = id;
    for (let p = parent.get(root); p !== undefined && p !== root; p = parent.get(root)) root = p;
    parent.set(id, root);
    return root;
  };
  for (const h of halfEdges) {
    parent.set(h.fromId, parent.get(h.fromId) ?? h.fromId);
    parent.set(h.toId, parent.get(h.toId) ?? h.toId);
    parent.set(find(h.fromId), find(h.toId));
  }
  const result = new Map<CornerId, CornerId>();
  for (const id of parent.keys()) result.set(id, find(id));
  return result;
}

/**
 * Enumerates all faces of the wall graph. The next half-edge after (u→v) is the one leaving v
 * that is first clockwise from (v→u), so bounded faces come out counter-clockwise. A dangling
 * wall is walked on both sides (edge followed by its twin).
 */
export function enumerateFaces(storey: Storey): Face[] {
  const halfEdges = buildHalfEdges(storey);
  const outgoing = outgoingByCorner(halfEdges);
  const components = componentRepresentatives(halfEdges);
  const visited = new Set<number>();
  const faces: Face[] = [];

  const next = (index: number): number => {
    const h = halfEdges[index];
    const list = h ? outgoing.get(h.toId) : undefined;
    if (!h || !list) return index;
    const pos = list.indexOf(h.twin);
    return list[(pos - 1 + list.length) % list.length] ?? index;
  };

  halfEdges.forEach((start, startIndex) => {
    if (visited.has(startIndex)) return;
    const edges: HalfEdge[] = [];
    for (let i = startIndex; !visited.has(i); i = next(i)) {
      visited.add(i);
      const h = halfEdges[i];
      if (h) edges.push(h);
    }
    const points = edges.map((e) => e.from);
    faces.push({
      edges,
      points,
      signedArea_m2: signedArea(points),
      componentKey: components.get(start.fromId) ?? start.fromId,
    });
  });
  return faces;
}

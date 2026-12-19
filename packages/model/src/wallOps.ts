import { produce, type Draft } from 'immer';
import type { ConstructionId } from './constructionTypes';
import { newId } from './ids';
import type { Corner, CornerId, Storey, Wall, WallId, WallKind } from './types';
import {
  distance,
  distanceToSegment,
  EPSILON_M,
  lerp,
  projectOnSegment,
  samePoint,
  segmentIntersection,
  type Vec2,
} from './vec2';

export interface WallProps {
  readonly thickness_m: number;
  readonly kind: WallKind;
}

type DraftStorey = Draft<Storey>;

function cornerAt(s: DraftStorey, p: Vec2): CornerId | undefined {
  return Object.values(s.corners).find((c) => samePoint(c, p))?.id;
}

function wallBetween(s: DraftStorey, a: CornerId, b: CornerId): WallId | undefined {
  return Object.values(s.walls).find(
    (w) => (w.startId === a && w.endId === b) || (w.startId === b && w.endId === a),
  )?.id;
}

function endpoints(s: DraftStorey, w: Wall): [Corner, Corner] {
  const a = s.corners[w.startId];
  const b = s.corners[w.endId];
  if (!a || !b) throw new Error(`Wall ${w.id} references a missing corner`);
  return [a, b];
}

function createCorner(s: DraftStorey, p: Vec2): CornerId {
  const id = newId<'Corner'>();
  s.corners[id] = { id, x: p.x, y: p.y };
  return id;
}

/** Splits wall `wallId` at the corner `cornerId` (which must lie on it) into two walls. Openings follow their centre. */
function splitAtCorner(s: DraftStorey, wallId: WallId, cornerId: CornerId): void {
  const wall = s.walls[wallId];
  const corner = s.corners[cornerId];
  if (!wall || !corner || wall.startId === cornerId || wall.endId === cornerId) return;
  const start = s.corners[wall.startId];
  if (!start) return;
  const split_m = distance(start, corner);
  delete s.walls[wallId];
  const firstId = newId<'Wall'>();
  const secondId = newId<'Wall'>();
  s.walls[firstId] = { ...wall, id: firstId, startId: wall.startId, endId: cornerId };
  s.walls[secondId] = { ...wall, id: secondId, startId: cornerId, endId: wall.endId };
  for (const o of Object.values(s.openings)) {
    if (o.wallId !== wallId) continue;
    if (o.center_m < split_m) o.wallId = firstId;
    else {
      o.wallId = secondId;
      o.center_m -= split_m;
    }
  }
}

/** Removes a wall's openings. */
function removeOpeningsOf(s: DraftStorey, wallId: WallId): void {
  for (const o of Object.values(s.openings)) if (o.wallId === wallId) delete s.openings[o.id];
}

/** Returns a corner at p: an existing one, one splitting a wall p lies on, or a new one. */
function resolveCorner(s: DraftStorey, p: Vec2): CornerId {
  const existing = cornerAt(s, p);
  if (existing) return existing;
  const id = createCorner(s, p);
  const host = Object.values(s.walls).find((w) => {
    const [a, b] = endpoints(s, w);
    return distanceToSegment(p, a, b) <= EPSILON_M;
  });
  if (host) splitAtCorner(s, host.id, id);
  return id;
}

/** Corners on segment ab (existing ones lying on it, plus new ones where walls cross it), sorted by position. */
function cornersAlong(s: DraftStorey, a: Vec2, b: Vec2): CornerId[] {
  const hits: { t: number; id: CornerId }[] = [];
  for (const wall of Object.values(s.walls)) {
    const [c, d] = endpoints(s, wall);
    const hit = segmentIntersection(a, b, c, d);
    if (!hit || samePoint(hit.point, c) || samePoint(hit.point, d)) continue;
    const id = createCorner(s, hit.point);
    splitAtCorner(s, wall.id, id);
    hits.push({ t: hit.t, id });
  }
  for (const corner of Object.values(s.corners)) {
    if (distanceToSegment(corner, a, b) <= EPSILON_M) {
      hits.push({ t: projectOnSegment(corner, a, b), id: corner.id });
    }
  }
  hits.sort((x, y) => x.t - y.t);
  return hits.map((h) => h.id).filter((id, i, ids) => id !== ids[i - 1]);
}

/**
 * Adds a straight wall from a to b. Snaps to existing corners, splits walls that the new wall
 * touches or crosses, and splits the new wall at those points, so walls only meet at corners.
 * Returns the IDs of the created wall segments.
 */
export function addWall(
  storey: Storey,
  a: Vec2,
  b: Vec2,
  props: WallProps,
): { storey: Storey; wallIds: WallId[] } {
  const wallIds: WallId[] = [];
  if (distance(a, b) <= EPSILON_M) return { storey, wallIds };
  const next = produce(storey, (s) => {
    resolveCorner(s, a);
    resolveCorner(s, b);
    const chain = cornersAlong(s, a, b);
    for (let i = 1; i < chain.length; i++) {
      const from = chain[i - 1];
      const to = chain[i];
      if (!from || !to || wallBetween(s, from, to)) continue;
      const id = newId<'Wall'>();
      s.walls[id] = { id, startId: from, endId: to, ...props };
      wallIds.push(id);
    }
  });
  return { storey: next, wallIds };
}

/** Removes a wall, its openings and any corners no longer used by a wall. */
export function removeWall(storey: Storey, wallId: WallId): Storey {
  return produce(storey, (s) => {
    delete s.walls[wallId];
    removeOpeningsOf(s, wallId);
    removeOrphanCorners(s);
  });
}

function removeOrphanCorners(s: DraftStorey): void {
  const used = new Set(Object.values(s.walls).flatMap((w) => [w.startId, w.endId]));
  for (const id of Object.keys(s.corners) as CornerId[]) {
    if (!used.has(id)) delete s.corners[id];
  }
}

export function updateWall(
  storey: Storey,
  wallId: WallId,
  patch: Partial<Pick<Wall, 'thickness_m' | 'kind' | 'flipSides'>>,
): Storey {
  return produce(storey, (s) => {
    const wall = s.walls[wallId];
    if (wall) Object.assign(wall, patch);
  });
}

/** Sets or clears (undefined → project default) the own construction of a wall. */
export function setWallConstruction(
  storey: Storey,
  wallId: WallId,
  constructionId: ConstructionId | undefined,
): Storey {
  return produce(storey, (s) => {
    const wall = s.walls[wallId];
    if (!wall) return;
    if (constructionId === undefined) delete wall.constructionId;
    else wall.constructionId = constructionId;
  });
}

/**
 * Moves a corner. If it lands on another corner, the two are merged
 * (walls that would collapse to zero length are removed).
 */
export function moveCorner(storey: Storey, cornerId: CornerId, p: Vec2): Storey {
  return produce(storey, (s) => {
    const corner = s.corners[cornerId];
    if (!corner) return;
    const target = Object.values(s.corners).find((c) => c.id !== cornerId && samePoint(c, p));
    if (!target) {
      corner.x = p.x;
      corner.y = p.y;
      return;
    }
    mergeCorner(s, cornerId, target.id);
  });
}

function mergeCorner(s: DraftStorey, from: CornerId, into: CornerId): void {
  for (const wall of Object.values(s.walls)) {
    if (wall.startId === from) wall.startId = into;
    if (wall.endId === from) wall.endId = into;
    const duplicate = Object.values(s.walls).some(
      (w) =>
        w.id !== wall.id &&
        ((w.startId === wall.startId && w.endId === wall.endId) ||
          (w.startId === wall.endId && w.endId === wall.startId)),
    );
    if (wall.startId === wall.endId || duplicate) {
      delete s.walls[wall.id];
      removeOpeningsOf(s, wall.id);
    }
  }
  delete s.corners[from];
}

/** Point on a wall's centre line at parameter t ∈ [0, 1]. */
export function pointOnWall(storey: Storey, wallId: WallId, t: number): Vec2 | undefined {
  const wall = storey.walls[wallId];
  const a = wall && storey.corners[wall.startId];
  const b = wall && storey.corners[wall.endId];
  return a && b ? lerp(a, b, t) : undefined;
}

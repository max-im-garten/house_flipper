import { produce, type Draft } from 'immer';
import { newId } from './ids';
import type { CornerId, Storey, Wall, WallId } from './types';
import { cross, sub } from './vec2';

/**
 * Copies the exterior walls of `source` into `target` (which is expected to be empty), with new IDs.
 * Exterior walls that were split by interior walls in the source are merged back into single walls.
 * Room metadata is not copied.
 */
export function copyExteriorWalls(source: Storey, target: Storey): Storey {
  const exterior = Object.values(source.walls).filter((w) => w.kind === 'exterior');
  const cornerMap = new Map<CornerId, CornerId>();
  return produce(target, (t) => {
    const mapCorner = (id: CornerId): CornerId => {
      const existing = cornerMap.get(id);
      if (existing) return existing;
      const c = source.corners[id];
      if (!c) throw new Error(`Wall references missing corner ${id}`);
      const copy = newId<'Corner'>();
      t.corners[copy] = { id: copy, x: c.x, y: c.y };
      cornerMap.set(id, copy);
      return copy;
    };
    for (const w of exterior) {
      const id = newId<'Wall'>();
      t.walls[id] = { ...w, id, startId: mapCorner(w.startId), endId: mapCorner(w.endId) };
    }
    mergeCollinearWalls(t);
  });
}

/** Walls touching a corner. */
const wallsAt = (s: Draft<Storey>, id: CornerId): Draft<Wall>[] =>
  Object.values(s.walls).filter((w) => w.startId === id || w.endId === id);

const otherEnd = (w: Wall, id: CornerId): CornerId => (w.startId === id ? w.endId : w.startId);

/**
 * Removes corners where exactly two walls of the same kind, thickness and construction meet in a straight line,
 * replacing the two walls by one. Only used on freshly copied walls, which have no openings.
 */
function mergeCollinearWalls(s: Draft<Storey>): void {
  for (const corner of Object.values(s.corners)) {
    const touching = wallsAt(s, corner.id);
    const [w1, w2] = touching;
    if (touching.length !== 2 || !w1 || !w2) continue;
    if (w1.kind !== w2.kind || w1.thickness_m !== w2.thickness_m) continue;
    if (w1.constructionId !== w2.constructionId) continue;
    const a = s.corners[otherEnd(w1, corner.id)];
    const b = s.corners[otherEnd(w2, corner.id)];
    if (!a || !b || Math.abs(cross(sub(corner, a), sub(b, corner))) > 1e-9) continue;
    const merged: WallId = newId<'Wall'>();
    s.walls[merged] = { ...w1, id: merged, startId: a.id, endId: b.id };
    delete s.walls[w1.id];
    delete s.walls[w2.id];
    delete s.corners[corner.id];
  }
}

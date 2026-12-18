import { describe, expect, it } from 'vitest';
import { createStorey } from './projectOps';
import { EXTERIOR, INTERIOR, rect, storeyWithLoop } from './testing';
import type { Storey } from './types';
import { addWall, moveCorner, removeWall, updateWall } from './wallOps';

const counts = (s: Storey) => ({
  corners: Object.keys(s.corners).length,
  walls: Object.keys(s.walls).length,
});

describe('addWall', () => {
  it('closes a rectangle into 4 corners and 4 walls', () => {
    expect(counts(storeyWithLoop(rect(10, 8)))).toEqual({ corners: 4, walls: 4 });
  });

  it('ignores zero-length walls', () => {
    const s = createStorey('EG', 0);
    const r = addWall(s, { x: 1, y: 1 }, { x: 1, y: 1 }, EXTERIOR);
    expect(r.wallIds).toHaveLength(0);
    expect(r.storey).toBe(s);
  });

  it('splits an existing wall at a T-junction', () => {
    const s = storeyWithLoop(rect(10, 8));
    const r = addWall(s, { x: 4, y: 0 }, { x: 4, y: 3 }, INTERIOR);
    // bottom wall split into 2, plus the new interior wall
    expect(counts(r.storey)).toEqual({ corners: 6, walls: 6 });
  });

  it('splits both walls where a new wall crosses the house', () => {
    const s = storeyWithLoop(rect(10, 8));
    const r = addWall(s, { x: 4, y: -1 }, { x: 4, y: 9 }, INTERIOR);
    // new wall: outside stub, inside part, outside stub = 3 segments; bottom and top split
    expect(r.wallIds).toHaveLength(3);
    expect(counts(r.storey)).toEqual({ corners: 8, walls: 9 });
  });

  it('does not duplicate an existing wall', () => {
    const s = storeyWithLoop(rect(10, 8));
    const r = addWall(s, { x: 0, y: 0 }, { x: 10, y: 0 }, EXTERIOR);
    expect(r.wallIds).toHaveLength(0);
    expect(counts(r.storey)).toEqual({ corners: 4, walls: 4 });
  });

  it('splits a new wall at existing corners lying on it', () => {
    let s = createStorey('EG', 0);
    s = addWall(s, { x: 5, y: 0 }, { x: 5, y: 5 }, INTERIOR).storey;
    const r = addWall(s, { x: 0, y: 0 }, { x: 10, y: 0 }, EXTERIOR);
    expect(r.wallIds).toHaveLength(2);
  });
});

describe('removeWall', () => {
  it('removes orphaned corners', () => {
    let s = createStorey('EG', 0);
    const r = addWall(s, { x: 0, y: 0 }, { x: 5, y: 0 }, EXTERIOR);
    s = removeWall(r.storey, r.wallIds[0]!);
    expect(counts(s)).toEqual({ corners: 0, walls: 0 });
  });
});

describe('updateWall', () => {
  it('changes thickness and kind', () => {
    const r = addWall(createStorey('EG', 0), { x: 0, y: 0 }, { x: 5, y: 0 }, EXTERIOR);
    const id = r.wallIds[0]!;
    const s = updateWall(r.storey, id, { thickness_m: 0.24, kind: 'interior' });
    expect(s.walls[id]).toMatchObject({ thickness_m: 0.24, kind: 'interior' });
  });
});

describe('moveCorner', () => {
  it('moves a corner', () => {
    const s = storeyWithLoop(rect(10, 8));
    const corner = Object.values(s.corners).find((c) => c.x === 10 && c.y === 8)!;
    const moved = moveCorner(s, corner.id, { x: 12, y: 8 });
    expect(moved.corners[corner.id]).toMatchObject({ x: 12, y: 8 });
  });

  it('merges onto another corner and drops collapsed walls', () => {
    let s = createStorey('EG', 0);
    s = addWall(s, { x: 0, y: 0 }, { x: 5, y: 0 }, EXTERIOR).storey;
    s = addWall(s, { x: 5, y: 0 }, { x: 5, y: 5 }, EXTERIOR).storey;
    const end = Object.values(s.corners).find((c) => c.x === 5 && c.y === 5)!;
    s = moveCorner(s, end.id, { x: 5, y: 0 });
    expect(counts(s)).toEqual({ corners: 2, walls: 1 });
  });
});

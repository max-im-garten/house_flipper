import { describe, expect, it } from 'vitest';
import { addOpening, removeOpening, setRoof, updateOpening } from './openingOps';
import { createStorey } from './projectOps';
import { EXTERIOR, INTERIOR, rect, storeyWithLoop } from './testing';
import { DEFAULT_ROOF, type Storey, type WallId } from './types';
import { addWall, removeWall } from './wallOps';

function wallAlongX(s: Storey, y: number): WallId {
  return Object.values(s.walls).find(
    (w) => s.corners[w.startId]!.y === y && s.corners[w.endId]!.y === y,
  )!.id;
}

describe('openings', () => {
  const house = storeyWithLoop(rect(10, 8));
  const south = wallAlongX(house, 0);

  it('adds a window with default dimensions', () => {
    const { storey, id } = addOpening(house, south, 'window', 3);
    expect(storey.openings[id!]).toMatchObject({
      kind: 'window',
      center_m: 3,
      width_m: 1.01,
      sill_m: 0.9,
    });
  });

  it('clamps the position into the wall', () => {
    const { storey, id } = addOpening(house, south, 'door', 0.1);
    expect(storey.openings[id!]!.center_m).toBeCloseTo(0.05 + 0.885 / 2);
  });

  it('rejects overlapping openings and too-short walls', () => {
    const first = addOpening(house, south, 'window', 3).storey;
    expect(addOpening(first, south, 'window', 3.5).id).toBeUndefined();
    const short = addWall(createStorey('EG', 0), { x: 0, y: 0 }, { x: 0.8, y: 0 }, EXTERIOR);
    expect(addOpening(short.storey, short.wallIds[0]!, 'window', 0.4).id).toBeUndefined();
  });

  it('rejects updates that no longer fit', () => {
    const { storey, id } = addOpening(house, south, 'window', 3);
    expect(updateOpening(storey, id!, { width_m: 20 })).toBe(storey);
    expect(updateOpening(storey, id!, { width_m: 1.5 }).openings[id!]!.width_m).toBe(1.5);
    const flipped = updateOpening(storey, id!, { hingeAtEnd: true, swingRight: true }).openings[
      id!
    ]!;
    expect([flipped.hingeAtEnd, flipped.swingRight]).toEqual([true, true]);
  });

  it('follows its wall when the wall is split by a new interior wall', () => {
    const { storey, id } = addOpening(house, south, 'window', 7);
    const split = addWall(storey, { x: 4, y: 0 }, { x: 4, y: 8 }, INTERIOR).storey;
    const o = split.openings[id!]!;
    expect(split.walls[o.wallId]).toBeDefined();
    expect(o.center_m).toBeCloseTo(3); // 7 m from x=0 → 3 m from the new corner at x=4
  });

  it('is removed with its wall, or on its own', () => {
    const { storey, id } = addOpening(house, south, 'window', 3);
    expect(removeWall(storey, south).openings).toEqual({});
    expect(removeOpening(storey, id!).openings).toEqual({});
  });
});

describe('setRoof', () => {
  it('sets and clears the roof', () => {
    const s = setRoof(createStorey('DG', 2.75), DEFAULT_ROOF);
    expect(s.roof?.type).toBe('gable');
    expect(setRoof(s, null).roof).toBeNull();
  });
});

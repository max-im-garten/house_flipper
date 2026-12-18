import { describe, expect, it } from 'vitest';
import { createStorey } from './projectOps';
import { copyExteriorWalls } from './storeyCopy';
import { INTERIOR, rect, storeyWithLoop } from './testing';
import { addWall } from './wallOps';
import { addRoomMeta } from './roomOps';

describe('copyExteriorWalls', () => {
  const ground = (() => {
    let s = storeyWithLoop(rect(10, 8));
    s = addWall(s, { x: 4, y: 0 }, { x: 4, y: 8 }, INTERIOR).storey; // splits top and bottom walls
    return addRoomMeta(s, { x: 2, y: 2 }, 'Küche', 'kitchen').storey;
  })();

  it('copies only exterior walls, merging the segments split by interior walls', () => {
    const upper = copyExteriorWalls(ground, createStorey('OG', 2.75));
    const walls = Object.values(upper.walls);
    expect(walls).toHaveLength(4);
    expect(walls.every((w) => w.kind === 'exterior')).toBe(true);
    expect(Object.keys(upper.corners)).toHaveLength(4);
  });

  it('creates new ids and does not copy room metadata', () => {
    const upper = copyExteriorWalls(ground, createStorey('OG', 2.75));
    const groundIds = new Set([...Object.keys(ground.walls), ...Object.keys(ground.corners)]);
    expect(
      [...Object.keys(upper.walls), ...Object.keys(upper.corners)].some((id) => groundIds.has(id)),
    ).toBe(false);
    expect(upper.rooms).toEqual({});
  });

  it('keeps the outline geometry', () => {
    const upper = copyExteriorWalls(ground, createStorey('OG', 2.75));
    const xs = Object.values(upper.corners)
      .map((c) => c.x)
      .sort((a, b) => a - b);
    expect(xs).toEqual([0, 0, 10, 10]);
  });

  it('does not merge collinear walls of different thickness', () => {
    let s = createStorey('EG', 0);
    s = addWall(s, { x: 0, y: 0 }, { x: 5, y: 0 }, { kind: 'exterior', thickness_m: 0.365 }).storey;
    s = addWall(s, { x: 5, y: 0 }, { x: 9, y: 0 }, { kind: 'exterior', thickness_m: 0.24 }).storey;
    expect(Object.keys(copyExteriorWalls(s, createStorey('OG', 2.75)).walls)).toHaveLength(2);
  });
});

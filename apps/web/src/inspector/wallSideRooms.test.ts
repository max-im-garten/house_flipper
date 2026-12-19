import { detectRooms } from '@hf/geometry';
import { addWall, INTERIOR, rect, storeyWithLoop, updateWall } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { wallSideRooms } from './wallSideRooms';

describe('wallSideRooms', () => {
  const added = addWall(storeyWithLoop(rect(10, 8)), { x: 4, y: 0 }, { x: 4, y: 8 }, INTERIOR);
  const storey = added.storey;
  const rooms = detectRooms(storey);
  const wall = storey.walls[added.wallIds[0]!]!;
  const westOf = (x: number) => rooms.find((r) => r.labelPoint.x < x);

  it('side A is left of the drawn line (start → end); flipping swaps the sides', () => {
    // Drawn upwards along x = 4: left is west.
    expect(wallSideRooms(storey, rooms, wall).a).toBe(westOf(4));
    const flipped = updateWall(storey, wall.id, { flipSides: true }).walls[wall.id]!;
    expect(wallSideRooms(storey, rooms, flipped).b).toBe(westOf(4));
  });

  it('exterior walls have the room on side A and nothing on side B', () => {
    const ext = Object.values(storey.walls).find((w) => w.kind === 'exterior')!;
    const sides = wallSideRooms(storey, rooms, ext);
    expect(sides.a).toBeDefined();
    expect(sides.b).toBeUndefined();
  });
});

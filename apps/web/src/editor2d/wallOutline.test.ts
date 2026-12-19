import { addWall, createStorey, EXTERIOR } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { wallLength_m } from './wallOutline';

describe('wallLength_m', () => {
  it('is the length of the drawn line', () => {
    const { storey, wallIds } = addWall(
      createStorey('EG', 0),
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      EXTERIOR,
    );
    const wall = storey.walls[wallIds[0]!]!;
    expect(wallLength_m(storey, wall)).toBeCloseTo(5);
  });
});

import { addWall, createStorey, EXTERIOR, rect, storeyWithLoop } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { wallLength_m, wallOutline } from './wallOutline';

describe('wallOutline', () => {
  it('is a plain rectangle for a free-standing wall', () => {
    const { storey, wallIds } = addWall(
      createStorey('EG', 0),
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      EXTERIOR,
    );
    const wall = storey.walls[wallIds[0]!]!;
    const outline = wallOutline(storey, wall)!;
    const ys = outline.map((p) => p.y);
    expect(Math.min(...ys)).toBeCloseTo(-0.1825);
    expect(Math.max(...ys)).toBeCloseTo(0.1825);
    expect(Math.min(...outline.map((p) => p.x))).toBeCloseTo(0);
    expect(wallLength_m(storey, wall)).toBeCloseTo(4);
  });

  it('extends into joints so corners close', () => {
    const s = storeyWithLoop(rect(10, 8));
    const bottom = Object.values(s.walls).find((w) => {
      const a = s.corners[w.startId]!;
      const b = s.corners[w.endId]!;
      return a.y === 0 && b.y === 0;
    })!;
    const xs = wallOutline(s, bottom)!.map((p) => p.x);
    expect(Math.min(...xs)).toBeCloseTo(-0.1825);
    expect(Math.max(...xs)).toBeCloseTo(10.1825);
  });
});

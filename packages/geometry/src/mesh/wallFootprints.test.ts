import { addWall, EXTERIOR, INTERIOR, rect, storeyWithLoop, vec } from '@hf/model';
import { createStorey } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { area_m2, signedArea_m2 } from '../polygon';
import { wallFootprints } from './wallFootprints';

const sumArea = (m: Map<unknown, readonly { x: number; y: number }[]>): number =>
  [...m.values()].reduce((s, p) => s + area_m2(p), 0);

describe('wallFootprints', () => {
  it('free-standing wall is a rectangle', () => {
    const { storey, wallIds } = addWall(createStorey('EG', 0), vec(0, 0), vec(4, 0), EXTERIOR);
    const fp = wallFootprints(storey).get(wallIds[0] ?? ('' as never));
    expect(fp).toEqual([vec(0, -0.1825), vec(4, -0.1825), vec(4, 0.1825), vec(0, 0.1825)]);
  });

  it('meets at exact mitre points in an L corner', () => {
    const storey = storeyWithLoop(rect(10, 8));
    const all = [...wallFootprints(storey).values()].flat();
    const has = (x: number, y: number): boolean =>
      all.some((p) => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9);
    expect(has(-0.1825, -0.1825)).toBe(true);
    expect(has(0.1825, 0.1825)).toBe(true);
    expect(has(10.1825, 8.1825)).toBe(true);
    expect(has(9.8175, 7.8175)).toBe(true);
  });

  it('footprints of a rectangle are CCW and tile the ring without overlap', () => {
    const storey = storeyWithLoop(rect(10, 8));
    const fps = wallFootprints(storey);
    for (const p of fps.values()) expect(signedArea_m2(p)).toBeGreaterThan(0);
    expect(sumArea(fps)).toBeCloseTo(10.365 * 8.365 - 9.635 * 7.635, 9);
  });

  it('T-junction: stem ends at the face of the through wall', () => {
    let storey = storeyWithLoop(rect(10, 8));
    storey = addWall(storey, vec(5, 0), vec(5, 8), INTERIOR).storey;
    const fps = wallFootprints(storey);
    const interior = Object.values(storey.walls).filter((w) => w.kind === 'interior');
    expect(interior).toHaveLength(1);
    const stem = fps.get(interior[0]?.id ?? ('' as never)) ?? [];
    const ys = stem.map((p) => p.y);
    expect(Math.min(...ys)).toBeCloseTo(0.1825, 9);
    expect(Math.max(...ys)).toBeCloseTo(7.8175, 9);
    expect(sumArea(fps)).toBeCloseTo(10.365 * 8.365 - 9.635 * 7.635 + 0.115 * (8 - 0.365), 9);
  });
});

import {
  addOpening,
  addWall,
  createStorey,
  EXTERIOR,
  vec,
  type Storey,
  type WallId,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { area_m2 } from '../polygon';
import { assertWellFormed, boundingBox, meshVolume_m3 } from './meshTestUtils';
import { wallFootprints } from './wallFootprints';
import { wallMesh } from './wallMesh';

function singleWall(): { storey: Storey; id: WallId } {
  const { storey, wallIds } = addWall(createStorey('EG', 1), vec(0, 0), vec(10, 0), EXTERIOR);
  return { storey, id: wallIds[0] as WallId };
}

describe('wallMesh', () => {
  it('plain wall: volume = footprint area x height, well formed, bounding box', () => {
    const { storey, id } = singleWall();
    const mesh = wallMesh(storey, id);
    assertWellFormed(mesh);
    expect(meshVolume_m3(mesh)).toBeCloseTo(10 * 0.365 * storey.height_m, 6);
    const box = boundingBox(mesh);
    expect(box.min).toEqual([0, -0.1825, 1].map((v) => expect.closeTo(v, 5)));
    expect(box.max[2]).toBeCloseTo(1 + storey.height_m, 5);
  });

  it('window removes width x height x thickness', () => {
    const { storey: bare, id } = singleWall();
    const { storey } = addOpening(bare, id, 'window', 5);
    const o = Object.values(storey.openings)[0];
    const mesh = wallMesh(storey, id);
    assertWellFormed(mesh);
    const expected = 10 * 0.365 * storey.height_m - (o?.width_m ?? 0) * (o?.height_m ?? 0) * 0.365;
    expect(meshVolume_m3(mesh)).toBeCloseTo(expected, 6);
  });

  it('door (sill 0) removes its volume too', () => {
    const { storey: bare, id } = singleWall();
    const { storey } = addOpening(bare, id, 'door', 3);
    const o = Object.values(storey.openings)[0];
    const expected = 10 * 0.365 * storey.height_m - (o?.width_m ?? 0) * (o?.height_m ?? 0) * 0.365;
    expect(meshVolume_m3(wallMesh(storey, id))).toBeCloseTo(expected, 6);
  });

  it('opening above the wall top is clipped', () => {
    const { storey: bare, id } = singleWall();
    const { storey } = addOpening(bare, id, 'window', 5);
    const topHeightAt = (): number => 1.5;
    const mesh = wallMesh(storey, id, { topHeightAt });
    // window sill 0.9, top clipped to 1.5 -> 0.6 high
    const o = Object.values(storey.openings)[0];
    expect(meshVolume_m3(mesh)).toBeCloseTo(10 * 0.365 * 1.5 - (o?.width_m ?? 0) * 0.6 * 0.365, 6);
  });

  it('gable top via topHeightAt + topBreaks matches the analytic volume', () => {
    const { storey, id } = singleWall();
    const topHeightAt = (p: { x: number }): number => 2 + 1 * (1 - Math.abs(p.x - 5) / 5);
    const topBreaks = (a: { x: number }, b: { x: number }): number[] => {
      const t = (5 - a.x) / (b.x - a.x);
      return t > 0 && t < 1 ? [t] : [];
    };
    const mesh = wallMesh(storey, id, { topHeightAt, topBreaks });
    assertWellFormed(mesh);
    // average height = 2.5 over the length
    expect(meshVolume_m3(mesh)).toBeCloseTo(10 * 0.365 * 2.5, 6);
    expect(boundingBox(mesh).max[2]).toBeCloseTo(1 + 3, 5);
  });

  it('mitred wall in a loop has volume footprint area x height', async () => {
    const { storeyWithLoop, rect } = await import('@hf/model');
    const storey = storeyWithLoop(rect(10, 8));
    const [id] = Object.keys(storey.walls) as WallId[];
    const fp = wallFootprints(storey).get(id as WallId) ?? [];
    expect(meshVolume_m3(wallMesh(storey, id as WallId))).toBeCloseTo(
      area_m2(fp) * storey.height_m,
      6,
    );
  });
});

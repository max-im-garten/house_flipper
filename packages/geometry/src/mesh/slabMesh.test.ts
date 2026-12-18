import { EXTERIOR, rect, storeyWithLoop, vec } from '@hf/model';
import { expect, it } from 'vitest';
import { area_m2 } from '../polygon';
import { buildingFootprints } from './buildingFootprints';
import { assertWellFormed, meshVolume_m3 } from './meshTestUtils';
import { slabMesh } from './slabMesh';
import { storeyMeshes } from './storeyMeshes';

it('slab volume = area x thickness for an L-shaped polygon', () => {
  const l = [vec(0, 0), vec(6, 0), vec(6, 2), vec(2, 2), vec(2, 5), vec(0, 5)];
  const mesh = slabMesh([l], 3, 0.25);
  assertWellFormed(mesh);
  expect(meshVolume_m3(mesh)).toBeCloseTo(area_m2(l) * 0.25, 9);
  expect(area_m2(l)).toBe(18);
});

it('building footprint of rect(10,8) is the outer outline', () => {
  const fps = buildingFootprints(storeyWithLoop(rect(10, 8), EXTERIOR));
  expect(fps).toHaveLength(1);
  expect(area_m2(fps[0] ?? [])).toBeCloseTo(10.365 * 8.365, 9);
});

it('a bare wall without a room has no building footprint', () => {
  const storey = storeyWithLoop([vec(0, 0), vec(4, 0)]);
  expect(buildingFootprints(storey)).toHaveLength(0);
});

it('storeyMeshes returns walls, panes and a slab', () => {
  const m = storeyMeshes(storeyWithLoop(rect(10, 8)));
  expect(m.walls).toHaveLength(4);
  expect(m.panes).toHaveLength(0);
  expect(meshVolume_m3(m.floorSlab)).toBeCloseTo(10.365 * 8.365 * 0.2, 4);
});

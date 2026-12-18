import { addOpening, addWall, createStorey, EXTERIOR, vec, type WallId } from '@hf/model';
import { expect, it } from 'vitest';
import { assertWellFormed, boundingBox } from './meshTestUtils';
import { openingPaneMesh } from './paneMesh';

it('pane lies in the wall centre plane with the opening size', () => {
  const { storey: s0, wallIds } = addWall(createStorey('EG', 0), vec(0, 2), vec(8, 2), EXTERIOR);
  const { storey, id } = addOpening(s0, wallIds[0] as WallId, 'window', 4);
  const o = id && storey.openings[id];
  if (!id || !o) throw new Error('no opening');
  const mesh = openingPaneMesh(storey, id);
  assertWellFormed(mesh);
  const box = boundingBox(mesh);
  expect(box.min[1]).toBeCloseTo(2, 6);
  expect(box.max[1]).toBeCloseTo(2, 6);
  expect(box.max[0]).toBeCloseTo(4 + o.width_m / 2, 6);
  expect(box.min[0]).toBeCloseTo(4 - o.width_m / 2, 6);
  expect(box.min[2]).toBeCloseTo(o.sill_m, 6);
  expect(box.max[2]).toBeCloseTo(o.sill_m + o.height_m, 6);
  expect(mesh.indices.length).toBe(12);
});

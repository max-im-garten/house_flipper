import {
  addConstruction,
  addWall,
  createProject,
  INTERIOR,
  rect,
  setDefaultConstruction,
  storeyWithLoop,
  updateStorey,
  updateWall,
  type Layer,
  type Project,
  type Storey,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { buildingFootprints } from './mesh/buildingFootprints';
import { signedArea_m2 } from './polygon';
import { detectRooms } from './rooms';
import { syncWallLayout } from './wallLayout';

const plaster: Layer = { materialId: 'plaster', thickness_m: 0.015 };
const brick: Layer = { materialId: 'brick', thickness_m: 0.365 };
const ks: Layer = { materialId: 'ks', thickness_m: 0.115 };

function project(storey: Storey, withConstructions = true): Project {
  let p = createProject('P', 'EG');
  const id = p.storeys[0]?.id;
  if (!id) throw new Error('no storey');
  p = updateStorey(p, id, () => ({ ...storey, id }));
  if (!withConstructions) return p;
  const ext = addConstruction(p, { name: 'AW', kind: 'exteriorWall', layers: [plaster, brick] });
  p = setDefaultConstruction(ext.project, 'exteriorWall', ext.id);
  const int = addConstruction(p, {
    name: 'IW',
    kind: 'interiorWall',
    layers: [plaster, ks, plaster],
  });
  return setDefaultConstruction(int.project, 'interiorWall', int.id);
}

const first = (p: Project): Storey => {
  const s = p.storeys[0];
  if (!s) throw new Error('no storey');
  return s;
};
const netArea = (s: Storey) => detectRooms(s).reduce((sum, r) => sum + r.netArea_m2, 0);

describe('syncWallLayout', () => {
  it('puts exterior walls outside their drawn line: 10 × 8 inside, thicker outside', () => {
    for (const loop of [rect(10, 8), [...rect(10, 8)].reverse()]) {
      const s = first(syncWallLayout(project(storeyWithLoop(loop))));
      for (const w of Object.values(s.walls)) expect(w.thickness_m).toBeCloseTo(0.38);
      expect(netArea(s)).toBeCloseTo(80, 6);
      const outline = buildingFootprints(s)[0] ?? [];
      expect(signedArea_m2(outline)).toBeCloseTo(10.76 * 8.76, 6);
    }
  });

  it('without a construction the drawn line is still the inner face', () => {
    const s = first(syncWallLayout(project(storeyWithLoop(rect(10, 8)), false)));
    expect(netArea(s)).toBeCloseTo(80, 6);
  });

  it('keeps an open exterior chain centred until the room is closed', () => {
    let st = storeyWithLoop([]);
    st = addWall(
      st,
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { thickness_m: 0.365, kind: 'exterior' },
    ).storey;
    const w = Object.values(first(syncWallLayout(project(st))).walls)[0];
    expect(w?.left_m).toBeCloseTo(0.19);
  });

  it('splits interior walls at their core and flips sides on request', () => {
    let st = storeyWithLoop(rect(10, 8));
    const added = addWall(st, { x: 4, y: 0 }, { x: 4, y: 8 }, INTERIOR);
    st = added.storey;
    const p = syncWallLayout(project(st));
    const id = added.wallIds[0];
    if (!id) throw new Error('no wall');
    const inner = first(p).walls[id];
    expect(inner?.thickness_m).toBeCloseTo(0.145);
    expect(inner?.left_m).toBeCloseTo(0.015 + 0.0575);
    const asym = addConstruction(p, { name: 'IW', kind: 'interiorWall', layers: [ks, plaster] });
    const withAsym = setDefaultConstruction(asym.project, 'interiorWall', asym.id);
    const flipped = updateStorey(withAsym, first(p).id, (s) =>
      updateWall(s, id, { flipSides: true }),
    );
    const w = first(syncWallLayout(flipped)).walls[id];
    expect(w?.left_m).toBeCloseTo(0.0575 + 0.015);
    const unflipped = first(syncWallLayout(withAsym)).walls[id];
    expect(unflipped?.left_m).toBeCloseTo(0.0575);
  });

  it('returns the same project when nothing changes', () => {
    const synced = syncWallLayout(project(storeyWithLoop(rect(10, 8))));
    expect(syncWallLayout(synced)).toBe(synced);
  });
});

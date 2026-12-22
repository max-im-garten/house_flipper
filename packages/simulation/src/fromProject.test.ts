import { syncWallLayout } from '@hf/geometry';
import { seedCatalogue } from '@hf/materials-db';
import {
  addConstruction,
  addRoomEmitter,
  addRoomMeta,
  addWall,
  createProject,
  rect,
  setDefaultConstruction,
  storeyWithLoop,
  updateEnergySettings,
  updateStorey,
  type ElementKind,
  type Layer,
  type Project,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { simModelFromProject } from './fromProject';
import { buildNetwork } from './buildNetwork';

const LAYERS: Partial<Record<ElementKind, Layer[]>> = {
  exteriorWall: [
    { materialId: 'plaster-gypsum-1200', thickness_m: 0.015 },
    { materialId: 'brick-hlz-w-700', thickness_m: 0.335 },
  ],
  interiorWall: [{ materialId: 'brick-hlz-w-700', thickness_m: 0.115 }],
  groundFloor: [
    { materialId: 'screed-cement-2000', thickness_m: 0.05 },
    { materialId: 'eps-040', thickness_m: 0.06 },
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.16 },
  ],
  topCeiling: [
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.18 },
    { materialId: 'glass-wool-035', thickness_m: 0.14 },
  ],
};

/** 8 × 5 m bungalow split into two rooms; the east room has underfloor heating, the west none. */
function twoRooms(): Project {
  let p = createProject('Test', 'EG');
  for (const [kind, layers] of Object.entries(LAYERS) as [ElementKind, Layer[]][]) {
    const added = addConstruction(p, { name: kind, kind, layers });
    p = setDefaultConstruction(added.project, kind, added.id);
  }
  const id = p.storeys[0]?.id;
  if (!id) throw new Error('no storey');
  let s = { ...storeyWithLoop(rect(8, 5)), id };
  s = addWall(s, { x: 4, y: 0 }, { x: 4, y: 5 }, { kind: 'interior', thickness_m: 0.115 }).storey;
  s = addRoomMeta(s, { x: 2, y: 2.5 }, 'West', 'living').storey;
  const east = addRoomMeta(s, { x: 6, y: 2.5 }, 'Ost', 'living');
  s = addRoomEmitter(east.storey, east.id, {
    kind: 'underfloor',
    specificOutput_W_m2: 60,
    ratedFlow_C: 35,
    ratedReturn_C: 30,
  }).storey;
  p = updateStorey(p, id, () => s);
  return syncWallLayout(updateEnergySettings(p, { postcode: '14467' }));
}

describe('simulation model from a project', () => {
  const { model, idealHeaterRooms, assumedMass } = simModelFromProject(twoRooms(), seedCatalogue());
  const west = model.rooms.find((r) => r.name === 'West');
  const east = model.rooms.find((r) => r.name === 'Ost');

  it('adds the shared interior wall once', () => {
    const shared = model.elements.filter((e) => e.far.type === 'room');
    expect(shared).toHaveLength(1);
  });

  it('flags a room without emitters and gives it an ideal heater', () => {
    expect(idealHeaterRooms).toEqual([west?.id]);
    expect(west?.heater?.ideal).toBe(true);
    expect(west?.heater?.maxPower_W).toBeGreaterThan(0);
    expect(east?.heater).toMatchObject({ ideal: false, underfloorShare: 1 });
  });

  it('injects underfloor heat into the floor slab, not the air', () => {
    const built = buildNetwork(model);
    const k = built.heaterRooms.findIndex((i) => model.rooms[i]?.id === east?.id);
    const eastAir = built.roomNodes[model.rooms.findIndex((r) => r.id === east?.id)];
    const inject = built.heaters[k]?.inject ?? [];
    expect(inject.length).toBeGreaterThan(0);
    expect(inject.every((x) => x.node !== eastAir)).toBe(true);
  });

  it('reports materials whose mass had to be assumed', () => {
    expect(assumedMass).toContain('eps-040');
  });
});

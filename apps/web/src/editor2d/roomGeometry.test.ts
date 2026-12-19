import { detectRooms, syncWallLayout } from '@hf/geometry';
import {
  addConstruction,
  createProject,
  rect,
  setDefaultConstruction,
  storeyWithLoop,
  updateStorey,
  type Layer,
  type Project,
  type Storey,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { addRoom, parseRoomSize } from './roomGeometry';

const L = (id: string, t: number): Layer => ({ materialId: id, thickness_m: t });

function withConstructions(storey?: Storey): Project {
  let p = createProject('P', 'EG');
  const id = p.storeys[0]!.id;
  if (storey) p = updateStorey(p, id, () => ({ ...storey, id }));
  const ext = addConstruction(p, {
    name: 'AW',
    kind: 'exteriorWall',
    layers: [L('plaster', 0.015), L('brick', 0.365)],
  });
  p = setDefaultConstruction(ext.project, 'exteriorWall', ext.id);
  const int = addConstruction(p, {
    name: 'IW',
    kind: 'interiorWall',
    layers: [L('plaster', 0.015), L('ks', 0.115), L('plaster', 0.015)],
  });
  return setDefaultConstruction(int.project, 'interiorWall', int.id);
}

/** Adds the room, syncs the wall layout and returns the net areas of all rooms. */
function build(
  p: Project,
  at: { x: number; y: number },
  text: string,
  kind: 'exterior' | 'interior',
) {
  const storey = p.storeys[0]!;
  const added = addRoom(p, storey, at, parseRoomSize(text)!, kind);
  const synced = syncWallLayout(updateStorey(p, storey.id, () => added.storey));
  return detectRooms(synced.storeys[0]!).map((r) => r.netArea_m2);
}

describe('parseRoomSize', () => {
  it('reads width × depth in several notations', () => {
    expect(parseRoomSize('4,5 x 3,2')).toEqual({ width_m: 4.5, depth_m: 3.2 });
    expect(parseRoomSize('4.5*3.2')).toEqual({ width_m: 4.5, depth_m: 3.2 });
    expect(parseRoomSize('4,5 3,2')).toEqual({ width_m: 4.5, depth_m: 3.2 });
    expect(parseRoomSize('450 × 320 cm')).toEqual({ width_m: 4.5, depth_m: 3.2 });
    expect(parseRoomSize('4,5')).toBeUndefined();
    expect(parseRoomSize('a x b')).toBeUndefined();
  });
});

describe('addRoom', () => {
  it('a free exterior room has exactly the typed clear size', () => {
    const areas = build(withConstructions(), { x: 0, y: 0 }, '4,5 x 3,2', 'exterior');
    expect(areas).toHaveLength(1);
    expect(areas[0]).toBeCloseTo(14.4, 6);
  });

  it('an interior room in the corner of a house uses the exterior walls as two sides', () => {
    const house = syncWallLayout(withConstructions(storeyWithLoop(rect(10, 8))));
    const areas = build(house, { x: 0, y: 0 }, '4 x 3', 'interior').sort((a, b) => a - b);
    expect(areas).toHaveLength(2);
    expect(areas[0]).toBeCloseTo(12, 6);
  });

  it('a free interior room also has the typed clear size', () => {
    const areas = build(withConstructions(), { x: 2, y: 2 }, '3 x 3', 'interior');
    expect(areas[0]).toBeCloseTo(9, 6);
  });
});

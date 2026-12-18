import { detectRooms } from '@hf/geometry';
import { parseProject, serializeProject } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from './demoHouse';

const house = buildDemoHouse((key) => key);
const [ground, attic] = house.storeys;

describe('buildDemoHouse', () => {
  it('has a ground floor and an attic with a gable roof', () => {
    expect(house.storeys).toHaveLength(2);
    expect(attic?.elevation_m).toBeCloseTo((ground?.elevation_m ?? 0) + (ground?.height_m ?? 0));
    expect(ground?.roof).toBeNull();
    expect(attic?.roof).toMatchObject({ type: 'gable', pitch_deg: 40, eavesHeight_m: 1 });
  });

  it('forms the planned rooms, each with its name attached', () => {
    const named = (s: typeof ground) =>
      s ? detectRooms(s).map((r) => (r.metaId ? s.rooms[r.metaId]?.name : undefined)) : [];
    expect(named(ground).sort()).toEqual(
      ['demo.room.hall', 'demo.room.kitchen', 'demo.room.living', 'demo.room.wc'].sort(),
    );
    expect(named(attic).sort()).toEqual(
      ['demo.room.bath', 'demo.room.bedroom', 'demo.room.child'].sort(),
    );
  });

  it('places all windows and doors', () => {
    const kinds = (s: typeof ground) => Object.values(s?.openings ?? {}).map((o) => o.kind);
    expect(kinds(ground).filter((k) => k === 'window')).toHaveLength(7);
    expect(kinds(ground).filter((k) => k === 'door')).toHaveLength(6);
    expect(kinds(attic)).toHaveLength(5);
  });

  it('survives a save/open round trip', () => {
    const result = parseProject(serializeProject(house));
    expect(result.ok && result.project).toEqual(house);
  });
});

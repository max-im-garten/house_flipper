import { detectRooms } from '@hf/geometry';
import { parseProject, serializeProject, updateHeatingSystem } from '@hf/model';
import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { analyseBuilding, computeConstruction } from '@hf/energy';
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

  it('has plausible default constructions that compute out of the box', () => {
    const cat = seedCatalogue();
    const u = (kind: keyof typeof house.defaultConstructions) => {
      const id = house.defaultConstructions[kind];
      const c = id ? house.constructions[id] : undefined;
      return c ? computeConstruction(c, cat) : undefined;
    };
    expect(u('exteriorWall')?.u?.U_W_m2K).toBeCloseTo(0.61, 2);
    expect(u('roof')?.u?.U_W_m2K).toBeGreaterThan(0.15);
    expect(u('roof')?.u?.U_W_m2K).toBeLessThan(0.22);
    expect(u('exteriorWall')?.glaser?.verdict).toBe('noCondensation');
    expect(u('roof')?.glaser?.verdict).toBe('noCondensation');
    for (const kind of ['interiorWall', 'groundFloor', 'intermediateFloor'] as const) {
      expect(u(kind)?.problems).toEqual([]);
    }
  });

  it('gives every window a catalogue product', () => {
    const windows = house.storeys
      .flatMap((s) => Object.values(s.openings))
      .filter((o) => o.kind === 'window');
    expect(windows.every((w) => seedCatalogue().window(w.windowId ?? '')?.Uw_W_m2K === 1.5)).toBe(
      true,
    );
  });

  it('has a complete energy model: every envelope part has a U-value', () => {
    const a = analyseBuilding(house, seedCatalogue());
    expect(a.missing).toEqual([]);
    expect(a.heatLoad?.rooms).toHaveLength(7);
    const perM2 = a.local.heat.Q_h_kWh_a / a.netFloorArea_m2;
    expect(perM2).toBeGreaterThan(40);
    expect(perM2).toBeLessThan(250);
  });

  it('has emitters in every room that cover the heat load at 55/45 but not all at 45/35', () => {
    const rooms = house.storeys.flatMap((s) => Object.values(s.rooms));
    expect(rooms.every((r) => (r.emitters?.length ?? 0) > 0)).toBe(true);
    const verdicts = (p: typeof house) =>
      analyseBuilding(p, seedCatalogue()).heatLoad?.rooms.map((r) => r.verdict) ?? [];
    expect(verdicts(house).every((v) => v === 'enough' || v === 'notNeeded')).toBe(true);
    const lowTemp = updateHeatingSystem(house, { flowTemp_C: 45, returnTemp_C: 35 });
    expect(verdicts(lowTemp).filter((v) => v === 'short').length).toBeGreaterThan(3);
  });
});

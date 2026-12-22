import { describe, expect, it } from 'vitest';
import { addConstruction, removeConstruction, resolveConstruction } from './constructionOps';
import { addMeasure, applyMeasures, removeMeasure, updateMeasure } from './measureOps';
import { addOpening } from './openingOps';
import { createProject, updateStorey } from './projectOps';
import { parseProject, serializeProject } from './serialization';
import { rect, storeyWithLoop } from './testing';
import type { MeasureTarget } from './measureTypes';
import type { WallId } from './types';

function setup() {
  let p = createProject('Haus', 'EG');
  const storeyId = p.storeys[0]!.id;
  p = updateStorey(p, storeyId, (s) => ({ ...storeyWithLoop(rect(10, 8)), id: s.id }));
  const wallIds = Object.keys(p.storeys[0]!.walls) as WallId[];
  p = updateStorey(p, storeyId, (s) => addOpening(s, wallIds[0]!, 'window', 3).storey);
  const added = addConstruction(p, { name: 'AW gedämmt', kind: 'exteriorWall', layers: [] });
  const walls: MeasureTarget[] = wallIds
    .slice(0, 2)
    .map((wallId) => ({ type: 'wall', storeyId, wallId }));
  return { p: added.project, storeyId, wallIds, walls, constructionId: added.id };
}

describe('measures', () => {
  it('apply to the targets only and leave the existing building unchanged', () => {
    const { p, walls, wallIds, constructionId } = setup();
    const { project } = addMeasure(p, {
      name: 'Dämmung',
      enabled: true,
      targets: walls,
      action: { type: 'construction', constructionId },
    });
    const after = applyMeasures(project);
    const wallOf = (q: typeof p, i: number) => q.storeys[0]!.walls[wallIds[i]!]!;
    expect(resolveConstruction(after, { type: 'wall', wall: wallOf(after, 0) })?.id).toBe(
      constructionId,
    );
    expect(wallOf(after, 2).constructionId).toBeUndefined();
    expect(wallOf(project, 0).constructionId).toBeUndefined();
  });

  it('skip disabled measures and set window values', () => {
    const { p, storeyId } = setup();
    const openingId = Object.keys(p.storeys[0]!.openings)[0] as never;
    const added = addMeasure(p, {
      name: 'Fenster',
      enabled: true,
      targets: [{ type: 'opening', storeyId, openingId }],
      action: { type: 'window', U_W_m2K: 0.8 },
    });
    const opening = (q: typeof p) => Object.values(q.storeys[0]!.openings)[0];
    expect(opening(applyMeasures(added.project))?.U_W_m2K).toBe(0.8);
    const off = updateMeasure(added.project, added.id, { enabled: false });
    expect(opening(applyMeasures(off))?.U_W_m2K).toBeUndefined();
    expect(removeMeasure(off, added.id).measures).toHaveLength(0);
  });

  it('are removed with their construction and survive a save/load round trip', () => {
    const { p, walls, constructionId } = setup();
    const { project } = addMeasure(p, {
      name: 'Dämmung',
      enabled: true,
      targets: walls,
      action: { type: 'construction', constructionId },
    });
    expect(removeConstruction(project, constructionId).measures).toHaveLength(0);
    const loaded = parseProject(serializeProject(project));
    expect(loaded.ok && loaded.project.measures).toEqual(project.measures);
  });

  it('change the heating system and keep it through a save/load round trip', () => {
    const { p } = setup();
    const { project } = addMeasure(p, {
      name: 'Wärmepumpe',
      enabled: true,
      targets: [],
      action: {
        type: 'heating',
        generator: 'heatPumpAir',
        flowTemp_C: 45,
        returnTemp_C: 35,
        hydraulicallyBalanced: true,
      },
    });
    const h = applyMeasures(project).energy.heating;
    expect(h).toMatchObject({
      generator: { kind: 'heatPumpAir' },
      flowTemp_C: 45,
      returnTemp_C: 35,
      hydraulicallyBalanced: true,
    });
    expect(project.energy.heating.generator.kind).toBe(p.energy.heating.generator.kind);
    const loaded = parseProject(serializeProject(project));
    expect(loaded.ok && loaded.project.measures).toEqual(project.measures);
  });
});

import {
  addConstruction,
  addOpening,
  createProject,
  rect,
  setDefaultConstruction,
  storeyWithLoop,
  updateStorey,
  type Project,
  type WallId,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { resolveConstruction } from '@hf/model';
import type { ConstructionRef, ElementRef } from '../state/elementRef';
import {
  assignAll,
  commonKind,
  constructionRefs,
  copyAndAssignAll,
  setThermalAll,
} from './bulkCommands';

function setup() {
  let p: Project = createProject('Haus', 'EG');
  const storeyId = p.storeys[0]!.id;
  p = updateStorey(p, storeyId, (s) => ({ ...storeyWithLoop(rect(10, 8)), id: s.id }));
  const ext = addConstruction(p, {
    name: 'AW',
    kind: 'exteriorWall',
    layers: [{ materialId: 'brick-hlz-w-700', thickness_m: 0.3 }],
  });
  p = setDefaultConstruction(ext.project, 'exteriorWall', ext.id);
  const wallIds = Object.keys(p.storeys[0]!.walls) as WallId[];
  const refs: ConstructionRef[] = wallIds.map((wallId) => ({ type: 'wall', storeyId, wallId }));
  return { p, storeyId, refs, defaultId: ext.id };
}

const wallOf = (p: Project, r: ConstructionRef) =>
  r.type === 'wall' ? p.storeys[0]!.walls[r.wallId] : undefined;

describe('bulk construction commands', () => {
  it('detects the common kind and rejects openings', () => {
    const { p, refs, storeyId } = setup();
    expect(commonKind(p, refs)).toBe('exteriorWall');
    expect(commonKind(p, [...refs, { type: 'floor', storeyId }])).toBeUndefined();
    const mixed: ElementRef[] = [refs[0]!, { type: 'opening', storeyId, openingId: 'o' as never }];
    expect(constructionRefs(mixed)).toBeUndefined();
  });

  it('copies the construction in effect and assigns it to the selection only', () => {
    const { p, refs, defaultId } = setup();
    const two = refs.slice(0, 2);
    const { project, id } = copyAndAssignAll(p, two, 'exteriorWall', 'AW (Kopie)');
    expect(project.constructions[id]?.layers).toEqual(p.constructions[defaultId]?.layers);
    expect(two.map((r) => wallOf(project, r)?.constructionId)).toEqual([id, id]);
    expect(wallOf(project, refs[2]!)?.constructionId).toBeUndefined();
    const back = assignAll(project, two, undefined);
    expect(
      two.map((r) => resolveConstruction(back, { type: 'wall', wall: wallOf(back, r)! })?.id),
    ).toEqual([defaultId, defaultId]);
  });

  it('sets the window U-value of every selected opening', () => {
    const { p, storeyId, refs } = setup();
    const wallId = refs[0]!.type === 'wall' ? refs[0]!.wallId : ('' as WallId);
    let q = updateStorey(p, storeyId, (s) => addOpening(s, wallId, 'window', 3).storey);
    q = updateStorey(q, storeyId, (s) => addOpening(s, wallId, 'window', 6).storey);
    const openings: ElementRef[] = Object.keys(q.storeys[0]!.openings).map((id) => ({
      type: 'opening',
      storeyId,
      openingId: id as never,
    }));
    const r = setThermalAll(q, openings, { U_W_m2K: 0.9 });
    expect(Object.values(r.storeys[0]!.openings).map((o) => o.U_W_m2K)).toEqual([0.9, 0.9]);
  });
});

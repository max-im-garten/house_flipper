import {
  applyMeasures,
  createProject,
  rect,
  resolveConstruction,
  storeyWithLoop,
  updateStorey,
  type WallId,
} from '@hf/model';
import { addConstruction, setDefaultConstruction } from '@hf/model';
import { describe, expect, it } from 'vitest';
import type { ConstructionRef } from '../state/elementRef';
import { copyConstructionOf, createMeasure } from './measureCommands';

describe('measure commands', () => {
  it('copies the construction in effect and plans it as a measure without touching the Bestand', () => {
    let p = createProject('Haus', 'EG');
    const storeyId = p.storeys[0]!.id;
    p = updateStorey(p, storeyId, (s) => ({ ...storeyWithLoop(rect(10, 8)), id: s.id }));
    const ext = addConstruction(p, {
      name: 'AW',
      kind: 'exteriorWall',
      layers: [{ materialId: 'brick-hlz-w-700', thickness_m: 0.3 }],
    });
    p = setDefaultConstruction(ext.project, 'exteriorWall', ext.id);
    const wallId = Object.keys(p.storeys[0]!.walls)[0] as WallId;
    const refs: ConstructionRef[] = [{ type: 'wall', storeyId, wallId }];
    const copy = copyConstructionOf(p, refs, 'exteriorWall', 'AW gedämmt');
    expect(copy.project.constructions[copy.id]?.layers).toEqual(p.constructions[ext.id]?.layers);
    const planned = createMeasure(copy.project, 'Dämmung', refs, {
      type: 'construction',
      constructionId: copy.id,
    });
    const wall = (q: typeof p) => q.storeys[0]!.walls[wallId]!;
    expect(resolveConstruction(planned, { type: 'wall', wall: wall(planned) })?.id).toBe(ext.id);
    const after = applyMeasures(planned);
    expect(resolveConstruction(after, { type: 'wall', wall: wall(after) })?.id).toBe(copy.id);
  });
});

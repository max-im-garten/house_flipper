import {
  createProject,
  setDefaultConstruction,
  updateStorey,
  type Project,
  type WallId,
} from '@hf/model';
import { rect, storeyWithLoop } from '@hf/model';
import { describe, expect, it } from 'vitest';
import {
  assignConstruction,
  constructionsOfKind,
  copyAsOwn,
  createConstructionFor,
  duplicateConstruction,
  elementConstruction,
  measureUsage,
} from './constructionCommands';
import type { ConstructionRef } from '../state/elementRef';

function setup(): { project: Project; ref: ConstructionRef; other: ConstructionRef } {
  const base = createProject('Haus', 'EG');
  const id = base.storeys[0]!.id;
  const project = updateStorey(base, id, () => ({ ...storeyWithLoop(rect(8, 6)), id }));
  const [a, b] = Object.keys(project.storeys[0]!.walls) as WallId[];
  return {
    project,
    ref: { type: 'wall', storeyId: id, wallId: a! },
    other: { type: 'wall', storeyId: id, wallId: b! },
  };
}

const brick = [{ materialId: 'brick-solid-1400', thickness_m: 0.24 }];

describe('construction commands', () => {
  it('makes the first construction of a kind the default for all such walls', () => {
    const { project, ref, other } = setup();
    const p = createConstructionFor(project, ref, 'AW', brick);
    expect(elementConstruction(p, ref)?.construction?.name).toBe('AW');
    expect(elementConstruction(p, other)?.construction?.name).toBe('AW');
    expect(elementConstruction(p, ref)?.ownId).toBeUndefined();
  });

  it('assigns further constructions and copies to the single element', () => {
    const { project, ref, other } = setup();
    let p = createConstructionFor(project, ref, 'AW', brick);
    p = copyAsOwn(p, ref, 'AW Kopie');
    expect(elementConstruction(p, ref)?.construction?.name).toBe('AW Kopie');
    expect(elementConstruction(p, other)?.construction?.name).toBe('AW');
    p = createConstructionFor(p, other, 'AW 2', brick);
    expect(elementConstruction(p, other)?.construction?.name).toBe('AW 2');
    expect(constructionsOfKind(p, 'exteriorWall')).toHaveLength(3);
    p = assignConstruction(p, other, undefined);
    expect(elementConstruction(p, other)?.construction?.name).toBe('AW');
  });

  it('handles floor, ceiling and roof references', () => {
    const { project } = setup();
    const floor: ConstructionRef = { type: 'floor', storeyId: project.storeys[0]!.id };
    const p = createConstructionFor(project, floor, 'BP', brick);
    expect(elementConstruction(p, floor)?.kind).toBe('groundFloor');
    expect(
      elementConstruction(setDefaultConstruction(p, 'groundFloor', undefined), floor)?.construction,
    ).toBeUndefined();
  });
});

describe('duplicateConstruction', () => {
  it('copies layers under a new id and name, unused', () => {
    const { project: base, ref } = setup();
    const project = createConstructionFor(base, ref, 'AW', brick);
    const source = Object.values(project.constructions)[0]!;
    const copy = duplicateConstruction(project, source.id, 'Kopie');
    expect(copy.id).toBeDefined();
    const c = copy.project.constructions[copy.id!]!;
    expect(c.name).toBe('Kopie');
    expect(c.layers).toEqual(source.layers);
    expect(c.kind).toBe(source.kind);
    expect(measureUsage(copy.project).size).toBe(0);
  });
});

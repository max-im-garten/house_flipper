import { describe, expect, it } from 'vitest';
import {
  addConstruction,
  constructionThickness_m,
  insertLayer,
  moveLayer,
  removeConstruction,
  removeLayer,
  replaceLayer,
  resolveConstruction,
  setDefaultConstruction,
  setStoreyConstruction,
  updateConstruction,
} from './constructionOps';
import type { Layer } from './constructionTypes';
import { setOpeningThermal, addOpening } from './openingOps';
import { addStoreyOnTop, createProject, updateStorey } from './projectOps';
import { rect, storeyWithLoop } from './testing';
import { DEFAULT_ROOF, type Project } from './types';
import { setWallConstruction } from './wallOps';

const brick: Layer = { materialId: 'brick-solid-1400', thickness_m: 0.24 };
const eps: Layer = { materialId: 'eps-035', thickness_m: 0.14 };
const plaster: Layer = { materialId: 'plaster-lime-1800', thickness_m: 0.015 };

function project(): Project {
  const base = createProject('Haus', 'EG');
  const eg = base.storeys[0]!;
  const withWalls = updateStorey(base, eg.id, (s) => ({
    ...storeyWithLoop(rect(8, 6)),
    id: s.id,
  }));
  return addStoreyOnTop(withWalls, 'OG').project;
}

describe('constructions', () => {
  it('resolves the default by wall kind and lets a wall override it', () => {
    let p = project();
    const a = addConstruction(p, { name: 'AW', kind: 'exteriorWall', layers: [plaster, brick] });
    const b = addConstruction(a.project, { name: 'AW+WDVS', kind: 'exteriorWall', layers: [eps] });
    p = setDefaultConstruction(b.project, 'exteriorWall', a.id);
    const eg = p.storeys[0]!;
    const wall = Object.values(eg.walls)[0]!;
    expect(resolveConstruction(p, { type: 'wall', wall })?.name).toBe('AW');

    p = updateStorey(p, eg.id, (s) => setWallConstruction(s, wall.id, b.id));
    const w2 = p.storeys[0]!.walls[wall.id]!;
    expect(resolveConstruction(p, { type: 'wall', wall: w2 })?.name).toBe('AW+WDVS');
    const cleared = setWallConstruction(p.storeys[0]!, wall.id, undefined).walls[wall.id]!;
    expect('constructionId' in cleared).toBe(false);
  });

  it('uses groundFloor for the lowest storey and intermediateFloor above', () => {
    let p = project();
    const g = addConstruction(p, { name: 'BP', kind: 'groundFloor', layers: [brick] });
    const i = addConstruction(g.project, { name: 'GD', kind: 'intermediateFloor', layers: [eps] });
    p = setDefaultConstruction(i.project, 'groundFloor', g.id);
    p = setDefaultConstruction(p, 'intermediateFloor', i.id);
    const [eg, og] = p.storeys;
    expect(resolveConstruction(p, { type: 'floor', storey: eg! })?.name).toBe('BP');
    expect(resolveConstruction(p, { type: 'floor', storey: og! })?.name).toBe('GD');
  });

  it('overrides roof, floor and ceiling per storey', () => {
    const p0 = project();
    const r = addConstruction(p0, { name: 'Dach', kind: 'roof', layers: [eps] });
    const og = { ...r.project.storeys[1]!, roof: DEFAULT_ROOF };
    const withRoof = setStoreyConstruction(og, 'roof', r.id);
    expect(resolveConstruction(r.project, { type: 'roof', storey: withRoof })?.name).toBe('Dach');
    expect(setStoreyConstruction(withRoof, 'roof', undefined).roof).toEqual(DEFAULT_ROOF);
    const f = setStoreyConstruction(og, 'floor', r.id);
    expect(f.floorConstructionId).toBe(r.id);
    expect(setStoreyConstruction(f, 'ceiling', r.id).ceilingConstructionId).toBe(r.id);
  });

  it('updates and removes constructions, clearing every reference', () => {
    let p = project();
    const a = addConstruction(p, { name: 'AW', kind: 'exteriorWall', layers: [brick] });
    p = setDefaultConstruction(a.project, 'exteriorWall', a.id);
    const eg = p.storeys[0]!;
    const wall = Object.values(eg.walls)[0]!;
    p = updateStorey(p, eg.id, (s) => setWallConstruction(s, wall.id, a.id));
    p = updateConstruction(p, a.id, { name: 'AW alt', layers: [plaster, brick] });
    expect(p.constructions[a.id]?.layers).toHaveLength(2);
    expect(constructionThickness_m(p.constructions[a.id]!)).toBeCloseTo(0.255, 6);

    p = removeConstruction(p, a.id);
    expect(p.constructions[a.id]).toBeUndefined();
    expect(p.defaultConstructions.exteriorWall).toBeUndefined();
    expect(p.storeys[0]!.walls[wall.id]!.constructionId).toBeUndefined();
  });

  it('edits layer lists immutably', () => {
    const layers = [plaster, brick];
    expect(insertLayer(layers, 2, eps)).toEqual([plaster, brick, eps]);
    expect(insertLayer(layers, -5, eps)[0]).toBe(eps);
    expect(removeLayer(layers, 0)).toEqual([brick]);
    expect(moveLayer([plaster, brick, eps], 0, 2)).toEqual([brick, eps, plaster]);
    expect(moveLayer(layers, 0, 9)).toEqual(layers);
    expect(replaceLayer(layers, 1, eps)).toEqual([plaster, eps]);
    expect(layers).toEqual([plaster, brick]);
  });

  it('stores window product and manual U-value on openings', () => {
    const s = storeyWithLoop(rect(8, 6));
    const wall = Object.values(s.walls)[0]!;
    const { storey, id } = addOpening(s, wall.id, 'window', 2);
    const o = setOpeningThermal(storey, id!, { windowId: 'w1', U_W_m2K: 1.1 }).openings[id!]!;
    expect(o.windowId).toBe('w1');
    expect(o.U_W_m2K).toBe(1.1);
    const cleared = setOpeningThermal(storey, id!, { U_W_m2K: undefined }).openings[id!]!;
    expect('U_W_m2K' in cleared).toBe(false);
  });
});

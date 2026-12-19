import { describe, expect, it } from 'vitest';
import type { Construction, Layer } from './constructionTypes';
import type { ConstructionId } from './constructionTypes';
import {
  defaultReferenceIndex,
  moveReference,
  sideWidths,
  stackInsert,
  stackMove,
  stackRemove,
  wallLeft_m,
  wallRight_m,
  type LayerStack,
} from './referenceLine';
import type { CornerId, WallId } from './types';

const L = (id: string, t: number): Layer => ({ materialId: id, thickness_m: t });
const plaster = L('plaster', 0.015);
const brick = L('brick', 0.365);
const eps = L('eps', 0.14);
const wall = (kind: Construction['kind'], layers: Layer[]) => ({ kind, layers });

describe('reference line', () => {
  it('defaults to the inner face for exterior walls and the core middle for interior walls', () => {
    expect(defaultReferenceIndex(wall('exteriorWall', [plaster, brick]))).toBe(0);
    const ks = L('ks', 0.115);
    expect(defaultReferenceIndex(wall('interiorWall', [plaster, ks, plaster]))).toBe(1.5);
  });

  it('splits the thickness into side A and side B', () => {
    expect(sideWidths({ layers: [plaster, brick], referenceIndex: 0 })).toEqual({
      a_m: 0,
      b_m: 0.38,
    });
    const s = sideWidths({ layers: [plaster, brick, plaster], referenceIndex: 1.5 });
    expect(s.a_m).toBeCloseTo(0.015 + 0.1825);
    expect(s.b_m).toBeCloseTo(0.1825 + 0.015);
  });

  it('adding an outside layer leaves the inside width unchanged', () => {
    const s: LayerStack = { layers: [plaster, brick], referenceIndex: 0 };
    const added = stackInsert(s, 2, eps);
    expect(added.referenceIndex).toBe(0);
    expect(sideWidths(added).a_m).toBe(0);
  });

  it('adding a layer on the inside of the line grows side A', () => {
    const s: LayerStack = { layers: [plaster, brick], referenceIndex: 1 };
    const added = stackInsert(s, 0, eps);
    expect(added.referenceIndex).toBe(2);
    expect(sideWidths(added).a_m).toBeCloseTo(0.155);
  });

  it('removing a layer keeps the line in place; removing the split layer puts it between', () => {
    const s: LayerStack = { layers: [plaster, brick, plaster], referenceIndex: 1.5 };
    expect(stackRemove(s, 0).referenceIndex).toBe(0.5);
    expect(stackRemove(s, 1).referenceIndex).toBe(1);
    expect(stackRemove(s, 2).referenceIndex).toBe(1.5);
  });

  it('a layer next to the line crosses it instead of swapping', () => {
    const s: LayerStack = { layers: [plaster, brick], referenceIndex: 1 };
    const down = stackMove(s, 0, 1);
    expect(down.layers).toEqual([plaster, brick]);
    expect(down.referenceIndex).toBe(0);
    const up = stackMove(s, 1, 0);
    expect(up.referenceIndex).toBe(2);
  });

  it('a line in the middle of a layer moves with it', () => {
    const s: LayerStack = { layers: [plaster, brick, eps], referenceIndex: 1.5 };
    expect(stackMove(s, 1, 2)).toEqual({ layers: [plaster, eps, brick], referenceIndex: 2.5 });
    expect(stackMove(s, 2, 1).referenceIndex).toBe(2.5);
  });

  it('moves in half steps and stays inside the stack', () => {
    const s: LayerStack = { layers: [plaster, brick], referenceIndex: 0 };
    expect(moveReference(s, -0.5).referenceIndex).toBe(0);
    expect(moveReference(moveReference(s, 0.5), 0.5).referenceIndex).toBe(1);
    expect(moveReference({ ...s, referenceIndex: 2 }, 0.5).referenceIndex).toBe(2);
  });

  it('wall side widths default to centred', () => {
    const w = {
      id: 'w' as WallId,
      startId: 'a' as CornerId,
      endId: 'b' as CornerId,
      thickness_m: 0.3,
      kind: 'exterior' as const,
    };
    expect(wallLeft_m(w)).toBe(0.15);
    expect(wallRight_m({ ...w, left_m: 0 })).toBe(0.3);
    expect(wallLeft_m({ ...w, constructionId: 'c' as ConstructionId, left_m: 0.1 })).toBe(0.1);
  });
});

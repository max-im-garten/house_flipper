import {
  addOpening,
  createStorey,
  DEFAULT_ROOF,
  rect,
  setRoof,
  storeyWithLoop,
  type Storey,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { storeyModel } from './buildingMeshes';

const maxZ = (positions: Float32Array) => {
  let max = -Infinity;
  for (let i = 2; i < positions.length; i += 3) max = Math.max(max, positions[i]!);
  return max;
};

function house(): Storey {
  const s = storeyWithLoop(rect(10, 8));
  const wallId = Object.keys(s.walls)[0]! as keyof Storey['walls'];
  return addOpening(s, wallId, 'window', 3).storey;
}

describe('storeyModel', () => {
  it('builds walls, panes, a floor slab and a ceiling for the top storey', () => {
    const m = storeyModel(house(), true);
    expect(m.walls).toHaveLength(4);
    expect(m.panes).toHaveLength(1);
    expect(m.ceiling).toBeDefined();
    expect(m.roof).toBeUndefined();
    expect(maxZ(m.walls[0]!.mesh.positions)).toBeCloseTo(2.75);
  });

  it('has no ceiling when another storey is above', () => {
    expect(storeyModel(house(), false).ceiling).toBeUndefined();
  });

  it('cuts walls to a gable roof: gable walls reach the ridge', () => {
    const roof = {
      ...DEFAULT_ROOF,
      type: 'gable' as const,
      pitch_deg: 45,
      eavesHeight_m: 1,
      overhang_m: 0,
    };
    const m = storeyModel(setRoof(house(), roof), true);
    expect(m.roof).toBeDefined();
    expect(m.ceiling).toBeUndefined();
    const wallTops = m.walls.map((w) => maxZ(w.mesh.positions));
    // ridge along x (angle 0): half width across y is 4.1825 m → ridge ≈ 1 + 4.1825 above the floor
    expect(Math.max(...wallTops)).toBeGreaterThan(4.5);
    expect(Math.min(...wallTops)).toBeLessThan(1.5);
  });

  it('builds no roof for a storey without closed rooms', () => {
    const s = setRoof(createStorey('DG', 0), DEFAULT_ROOF);
    expect(storeyModel(s, true).roof).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { type Roof, type RoofType, vec } from '@hf/model';
import { roofGeometry } from './roofGeometry';

const tan35 = Math.tan((35 * Math.PI) / 180);
// 10 x 8 m box centred on the origin
const box = [vec(-5, -4), vec(5, -4), vec(5, 4), vec(-5, 4)];

const roofOf = (type: RoofType, extra: Partial<Roof> = {}): Roof => ({
  type,
  pitch_deg: 35,
  ridgeAngle_deg: 0,
  eavesHeight_m: 1,
  overhang_m: 0,
  ...extra,
});
const geo = (type: RoofType, extra: Partial<Roof> = {}) =>
  roofGeometry({ roof: roofOf(type, extra), footprint: box, floorZ: 0 });

describe('flat', () => {
  const g = geo('flat');
  it('is level at eaves height', () => {
    expect(g.heightAt(vec(0, 0))).toBeCloseTo(1);
    expect(g.ridgeHeight_m).toBe(1);
    expect(g.breakParams(vec(-4, 0), vec(4, 0))).toEqual([]);
    expect(g.gableInfill.indices.length).toBe(0);
  });
});

describe('shed', () => {
  const g = geo('shed');
  it('rises across the ridge angle from the low side', () => {
    expect(g.heightAt(vec(0, -4))).toBeCloseTo(1);
    expect(g.heightAt(vec(0, 4))).toBeCloseTo(1 + 8 * tan35);
    expect(g.ridgeHeight_m).toBeCloseTo(1 + 8 * tan35);
    expect(g.breakParams(vec(0, -4), vec(0, 4))).toEqual([]);
  });
});

describe('gable', () => {
  const g = geo('gable');
  it('has the analytic ridge and eaves heights', () => {
    expect(g.heightAt(vec(0, 0))).toBeCloseTo(1 + 4 * tan35);
    expect(g.heightAt(vec(2, 0))).toBeCloseTo(1 + 4 * tan35);
    expect(g.heightAt(vec(0, 4))).toBeCloseTo(1);
    expect(g.heightAt(vec(5, -4))).toBeCloseTo(1);
    expect(g.heightAt(vec(0, 2))).toBeCloseTo(1 + 2 * tan35);
    expect(g.ridgeHeight_m).toBeCloseTo(1 + 4 * tan35);
  });
  it('reports the ridge crossing', () => {
    expect(g.breakParams(vec(0, -3), vec(0, 3))).toEqual([expect.closeTo(0.5)]);
    expect(g.breakParams(vec(0, -2), vec(0, 4))[0]).toBeCloseTo(1 / 3);
    expect(g.breakParams(vec(-4, 1), vec(4, 1))).toEqual([]);
  });
  it('falls back to eaves height outside the roof', () => {
    expect(g.heightAt(vec(20, 0))).toBe(1);
  });
});

describe('hip', () => {
  const g = geo('hip');
  it('has a 2 m ridge at the centre height', () => {
    expect(g.heightAt(vec(0, 0))).toBeCloseTo(1 + 4 * tan35);
    expect(g.heightAt(vec(1, 0))).toBeCloseTo(1 + 4 * tan35);
    expect(g.heightAt(vec(2, 0))).toBeCloseTo(1 + 3 * tan35);
    expect(g.heightAt(vec(-4, 0))).toBeCloseTo(1 + 1 * tan35);
    expect(g.heightAt(vec(5, 0))).toBeCloseTo(1);
  });
  it('has the hip line on the diagonal', () => {
    expect(g.heightAt(vec(-4, -3))).toBeCloseTo(1 + tan35);
    expect(g.heightAt(vec(-3, -3))).toBeCloseTo(1 + tan35 * 1);
    expect(g.heightAt(vec(-2, -2))).toBeCloseTo(1 + 2 * tan35);
  });
  it('reports ridge end and hip line kinks', () => {
    // along the ridge line: kinks at the ridge ends x = -1 and x = 1
    expect(g.breakParams(vec(-5, 0), vec(5, 0))).toEqual([
      expect.closeTo(0.4),
      expect.closeTo(0.6),
    ]);
    expect(g.breakParams(vec(0, -3), vec(0, 3))).toEqual([expect.closeTo(0.5)]);
  });
  it('is a pyramid for a square footprint', () => {
    const sq = roofGeometry({
      roof: roofOf('hip'),
      footprint: [vec(0, 0), vec(8, 0), vec(8, 8), vec(0, 8)],
      floorZ: 0,
    });
    expect(sq.heightAt(vec(4, 4))).toBeCloseTo(1 + 4 * tan35);
    expect(sq.breakParams(vec(0, 4), vec(8, 4))).toEqual([expect.closeTo(0.5)]);
  });
});

describe('orientation', () => {
  it('swaps with ridgeAngle 90 degrees', () => {
    const g = geo('gable', { ridgeAngle_deg: 90 });
    // ridge now along y, across the 10 m side: half width 5
    expect(g.heightAt(vec(0, 0))).toBeCloseTo(1 + 5 * tan35);
    expect(g.heightAt(vec(5, 0))).toBeCloseTo(1);
    expect(g.heightAt(vec(0, 4))).toBeCloseTo(1 + 5 * tan35);
  });
  it('keeps hip ridge along the long side regardless of angle', () => {
    const g = geo('hip', { ridgeAngle_deg: 90 });
    expect(g.heightAt(vec(2, 0))).toBeCloseTo(1 + 3 * tan35);
    expect(g.heightAt(vec(0, 0))).toBeCloseTo(1 + 4 * tan35);
  });
  it('is consistent at the box corners for an arbitrary angle', () => {
    const rad = (30 * Math.PI) / 180;
    const rot = (p: { x: number; y: number }) =>
      vec(p.x * Math.cos(rad) - p.y * Math.sin(rad), p.x * Math.sin(rad) + p.y * Math.cos(rad));
    const fp = box.map(rot);
    for (const type of ['flat', 'shed', 'gable', 'hip'] as const) {
      const g = roofGeometry({
        roof: roofOf(type, { ridgeAngle_deg: 30 }),
        footprint: fp,
        floorZ: 0,
      });
      expect(g.heightAt(rot(vec(5, 4)))).toBeCloseTo(type === 'shed' ? 1 + 8 * tan35 : 1);
      expect(g.heightAt(rot(vec(-5, -4)))).toBeCloseTo(1);
      if (type === 'gable') expect(g.heightAt(rot(vec(0, 0)))).toBeCloseTo(1 + 4 * tan35);
    }
  });
});

describe('overhang', () => {
  const o = 0.5;
  it('lowers the drip edge and grows the outline', () => {
    const g = geo('gable', { overhang_m: o });
    expect(g.heightAt(vec(0, 4 + o))).toBeCloseTo(1 - o * tan35);
    expect(g.heightAt(vec(0, 4))).toBeCloseTo(1);
    expect(g.outline).toEqual([
      expect.objectContaining({ x: expect.closeTo(-5.5), y: expect.closeTo(-4.5) }),
      expect.objectContaining({ x: expect.closeTo(5.5), y: expect.closeTo(-4.5) }),
      expect.objectContaining({ x: expect.closeTo(5.5), y: expect.closeTo(4.5) }),
      expect.objectContaining({ x: expect.closeTo(-5.5), y: expect.closeTo(4.5) }),
    ]);
  });
  it('keeps hip corners on the hip line', () => {
    const g = geo('hip', { overhang_m: o });
    expect(g.heightAt(vec(-5 - o, -4 - o))).toBeCloseTo(1 - o * tan35);
  });
});

import { analyseBuilding, computeConstruction } from '@hf/energy';
import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { oldBungalow } from './advisor.fixtures';
import { co2Payback_a } from './envelopeRule';
import { recommend } from './recommend';
import { SEED_LIMITS } from './seedParams';
import { VARIANT_TEMPLATES } from './variantTemplates';

const cat = seedCatalogue();
const project = oldBungalow();
const baseline = analyseBuilding(project, cat);
const recs = recommend(project, cat, baseline, SEED_LIMITS);
const byId = (prefix: string) => recs.find((r) => r.id.startsWith(prefix));

describe('advisor rules on an unrenovated bungalow', () => {
  it('fire for walls, top ceiling, windows, hydraulic balancing and the heat pump', () => {
    for (const id of ['exteriorWall', 'topCeiling', 'windows', 'hydraulicBalance', 'heatPump'])
      expect(byId(id), id).toBeDefined();
  });

  it('do not offer basement-ceiling insulation for a slab on ground', () => {
    expect(byId('floor')).toBeUndefined();
  });

  it('put the GModG §35 top ceiling duty first', () => {
    expect(recs[0]?.group).toBe('topCeiling');
    expect(recs[0]?.legalNote).toBe('topCeilingDuty');
  });

  it('offer a conventional and an ecological variant for every envelope recommendation', () => {
    for (const r of recs.filter((x) => x.kind === 'envelope' || x.kind === 'windows')) {
      expect(
        r.variants.some((v) => v.ecological),
        r.id,
      ).toBe(true);
      expect(
        r.variants.some((v) => !v.ecological),
        r.id,
      ).toBe(true);
    }
  });

  it('size each envelope variant to the thinnest insulation that reaches the target U', () => {
    for (const r of recs.filter((x) => x.kind === 'envelope')) {
      const target = SEED_LIMITS.target[r.group ?? 'exteriorWall'];
      for (const v of r.variants.filter((x) => x.reachesTarget)) {
        expect(v.U_after_W_m2K, v.id).toBeLessThanOrEqual(target);
        const t = VARIANT_TEMPLATES.find((x) => x.id === v.id)!;
        const thinner = v.construction!.layers.map((l) =>
          l.materialId === t.insulation.materialId && l.thickness_m === v.insulation_m
            ? { ...l, thickness_m: v.insulation_m! - t.step_m }
            : l,
        );
        const U = computeConstruction({ ...v.construction!, layers: thinner }, cat).u?.U_W_m2K;
        expect(U, v.id).toBeGreaterThan(target);
      }
    }
  });

  it('save energy with every variant and never change the project', () => {
    const before = JSON.stringify(project);
    for (const r of recs)
      for (const v of r.variants) expect(v.effect.finalEnergy_kWh_a, v.id).toBeGreaterThan(0);
    expect(JSON.stringify(project)).toBe(before);
  });

  it('rank wall variants by their U-value (thicker insulation is not penalised by geometry)', () => {
    const wall = byId('exteriorWall')?.variants ?? [];
    for (let i = 1; i < wall.length; i += 1)
      expect(wall[i]?.U_after_W_m2K ?? 0).toBeGreaterThanOrEqual(wall[i - 1]?.U_after_W_m2K ?? 0);
  });

  it('price the seeded variants with subsidy and a positive payback', () => {
    const stone = byId('topCeiling')?.variants.find((v) => v.id === 'ceiling-top-stone-wool');
    const pump = byId('heatPump')?.variants[0];
    expect(stone?.investment?.funding_EUR).toBeGreaterThan(0);
    expect(stone?.investment?.payback_a).toBeGreaterThan(0);
    expect(pump?.investment?.costRowId).toBe('C43');
  });

  it('list the rooms that are too small for a heat pump at 45/35 (no emitters entered)', () => {
    expect(byId('heatPump')?.facts.shortRooms).toEqual(['Wohnen']);
  });
});

describe('CO₂ payback', () => {
  it('is manufacturing CO₂ over yearly savings: 1500 kg / 500 kg/a = 3 a', () => {
    expect(co2Payback_a(1500, 500)).toBe(3);
    expect(co2Payback_a(-10, 500)).toBe(0);
    expect(co2Payback_a(1500, 0)).toBeUndefined();
  });
});

describe('variant templates', () => {
  it('refer to materials of the catalogue that have a λ', () => {
    for (const t of VARIANT_TEMPLATES)
      for (const id of [
        t.insulation.materialId,
        t.insulation.inhomogeneous?.materialId,
        ...t.finish.map((l) => l.materialId),
      ])
        if (id) expect(cat.material(id)?.lambda_W_mK, `${t.id}: ${id}`).toBeDefined();
  });
});

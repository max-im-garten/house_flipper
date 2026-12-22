import { analyseBuilding, analyseMeasures } from '@hf/energy';
import { seedCatalogue } from '@hf/materials-db';
import { addConstruction, addMeasure, type Project } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { oldBungalow } from './advisor.fixtures';
import { recommend } from './recommend';
import { fundedMeasureOf, roadmap } from './roadmap';
import { SEED_LIMITS } from './seedParams';

const cat = seedCatalogue();
const bestand = oldBungalow();
const baseline = analyseBuilding(bestand, cat);
const recs = recommend(bestand, cat, baseline, SEED_LIMITS);

/** Adopts the first variant of the given recommendations, like the web's adoptVariant. */
function adopt(p: Project, kinds: readonly string[]): Project {
  let next = p;
  for (const rec of recs.filter((r) => kinds.includes(r.id.split(':')[0] ?? ''))) {
    const v = rec.variants[0];
    if (!v) continue;
    let action = v.action;
    if (v.construction) {
      const added = addConstruction(next, { ...v.construction });
      next = added.project;
      action = { type: 'construction', constructionId: added.id };
    }
    next = addMeasure(next, {
      name: rec.id,
      enabled: true,
      targets: rec.targets,
      action,
      variantId: v.id,
    }).project;
  }
  return next;
}

describe('roadmap', () => {
  const planned = adopt(bestand, ['topCeiling', 'exteriorWall', 'windows']);
  const steps = roadmap(planned, cat, baseline);

  it('has one step per enabled measure; the last equals all measures together', () => {
    expect(steps).toHaveLength(3);
    const all = analyseMeasures(planned, cat).local.system.finalEnergyTotal_kWh;
    expect(steps.at(-1)?.after.local.system.finalEnergyTotal_kWh).toBeCloseTo(all, 6);
  });

  it('adds up the step savings to the total saving', () => {
    const sum = steps.reduce((s, x) => s + x.saved_kWh_a, 0);
    const total =
      baseline.local.system.finalEnergyTotal_kWh -
      (steps.at(-1)?.after.local.system.finalEnergyTotal_kWh ?? 0);
    expect(sum).toBeCloseTo(total, 6);
    for (const s of steps) expect(s.saved_kWh_a).toBeGreaterThan(0);
  });

  it('prices adopted variants by the area of their elements', () => {
    const top = steps[0];
    const rec = recs[0];
    expect(top?.area_m2).toBeCloseTo(rec?.facts.area_m2 ?? 0, 6);
    expect(top?.investment?.cost_min_EUR).toBeGreaterThan(0);
  });

  it('maps variant ids to their subsidy line', () => {
    expect(fundedMeasureOf('wall-etics-hemp')).toBe('exteriorWall');
    expect(fundedMeasureOf('heatpump-air-45')).toBe('heatPump');
    expect(fundedMeasureOf('custom')).toBeUndefined();
  });
});

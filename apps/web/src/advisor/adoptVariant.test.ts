import { recommend, SEED_LIMITS } from '@hf/advisor';
import { analyseBuilding, analyseMeasures } from '@hf/energy';
import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from '../demo/demoHouse';
import { adoptVariant, isAdopted } from './adoptVariant';

const cat = seedCatalogue();
const house = { ...buildDemoHouse((key) => key), measures: [] };
const baseline = analyseBuilding(house, cat);
const recs = recommend(house, cat, baseline, SEED_LIMITS);

describe('adoptVariant', () => {
  it('adds the sized construction and a measure whose effect equals the variant effect', () => {
    const rec = recs.find((r) => r.kind === 'envelope');
    const variant = rec?.variants[0];
    if (!rec || !variant) throw new Error('demo house has no envelope recommendation');
    const p = adoptVariant(house, rec, variant, 'Dach dämmen');
    expect(p.measures).toHaveLength(1);
    expect(isAdopted(p, 'Dach dämmen')).toBe(true);
    const m = p.measures[0];
    const id = m?.action.type === 'construction' ? m.action.constructionId : undefined;
    expect(id && p.constructions[id]?.layers).toEqual(variant.construction?.layers);
    const after = analyseMeasures(p, cat);
    const saved =
      baseline.local.system.finalEnergyTotal_kWh - after.local.system.finalEnergyTotal_kWh;
    expect(saved).toBeCloseTo(variant.effect.finalEnergy_kWh_a, 6);
  });

  it('adopts a heating variant as a measure without a construction', () => {
    const rec = recs.find((r) => r.kind === 'hydraulicBalance' || r.kind === 'heatPump');
    const variant = rec?.variants[0];
    if (!rec || !variant) return;
    const p = adoptVariant(house, rec, variant, 'Heizung');
    expect(p.measures[0]?.action.type).toBe('heating');
    expect(Object.keys(p.constructions)).toHaveLength(Object.keys(house.constructions).length);
  });
});

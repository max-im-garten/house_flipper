import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { analyseBuilding } from '@hf/energy';
import { buildDemoHouse } from '../demo/demoHouse';
import { delta, summarise } from './energySummary';

describe('summarise', () => {
  it('takes the headline figures of the demo house', () => {
    const a = analyseBuilding(
      buildDemoHouse((key) => key),
      seedCatalogue(),
    );
    const s = summarise(a);
    expect(s.finalEnergy_kWh).toBe(a.local.system.finalEnergyTotal_kWh);
    expect(s.costs_EUR).toBeGreaterThan(0);
    expect(s.H_T_prime_W_m2K).toBeGreaterThan(0);
    expect(s.heatLoad_W).toBeGreaterThan(0); // the demo has a postcode
  });
});

describe('delta', () => {
  it('gives absolute and relative change', () => {
    expect(delta(8000, 10000)).toEqual({ abs: -2000, rel: -0.2 });
    expect(delta(5, 0)).toEqual({ abs: 5, rel: undefined });
    expect(delta(undefined, 3)).toBeUndefined();
  });
});

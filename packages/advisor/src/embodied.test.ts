import { parseCsv, seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import ecologyCsv from '../../materials-db/seed/ecology.csv?raw';
import { CARBON_PROXIES } from './carbonProxies';
import { embodiedCarbon } from './embodied';

const cat = seedCatalogue();

describe('embodiedCarbon', () => {
  it('keeps emissions and stored carbon apart: Thermo Hanf EPD, 0.1 m × 10 m²', () => {
    // ecology.csv: GWP-total −20.3, GWP-biogenic −53.5 kg CO₂e/m³; V = 1 m³.
    const e = embodiedCarbon(
      [{ materialId: 'thermo-hanf-combi-jute-040', thickness_m: 0.1 }],
      10,
      cat,
    );
    expect(e.fossil_kgCO2e).toBeCloseTo(-20.3 + 53.5, 6);
    expect(e.stored_kgCO2e).toBeCloseTo(-53.5, 6);
    expect(e.missing).toEqual([]);
  });

  it('counts a positive GWP-biogenic as emission, not as stored carbon', () => {
    // plaster-lime-1800: total 395.2, biogenic +0.01344 → nothing stored.
    const e = embodiedCarbon([{ materialId: 'plaster-lime-1800', thickness_m: 0.01 }], 100, cat);
    expect(e.stored_kgCO2e).toBe(0);
    expect(e.fossil_kgCO2e).toBeCloseTo(395.2, 6);
  });

  it('scales the generic dataset by density for products without EPD', () => {
    // GUTEX Multitherm ρ 140 vs generic wood fibre 160 kg/m³ (total −162.7, biogenic −278.2).
    const e = embodiedCarbon([{ materialId: 'gutex-multitherm-040', thickness_m: 0.1 }], 10, cat);
    const f = 140 / 160;
    expect(e.generic).toEqual(['gutex-multitherm-040']);
    expect(e.stored_kgCO2e).toBeCloseTo(-278.2 * f, 6);
    expect(e.fossil_kgCO2e).toBeCloseTo((-162.7 + 278.2) * f, 6);
  });
});

describe('carbon proxies', () => {
  const notes = new Map(parseCsv(ecologyCsv).map((r) => [r['material_id'], r['notes'] ?? '']));
  it('only fill gaps, with the density named in the generic dataset row', () => {
    for (const [id, p] of Object.entries(CARBON_PROXIES)) {
      expect(cat.material(id)?.ecology?.gwpTotalA1A3_kgCO2e_m3, id).toBeUndefined();
      expect(cat.material(id)?.rho_kg_m3, id).toBeDefined();
      expect(notes.get(p.genericId), id).toContain(`${p.genericRho_kg_m3} kg/m3`);
    }
  });
});

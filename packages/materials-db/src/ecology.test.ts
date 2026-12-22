import { describe, expect, it } from 'vitest';
import { createCatalogue } from './catalogue';
import { parseCsv } from './csv';
import { ecologyFromRow, gwpFossilA1A3_kgCO2e_m3, withEcology } from './ecology';
import { seedCatalogue } from './seedCatalogue';
import type { Material } from './types';

const CSV = `material_id,bio_based,gwp_total_a1a3_kgCO2e_m3,gwp_biogenic_a1a3_kgCO2e_m3,labels,source_ids,notes
a,yes,-80,-100,natureplus;Blauer Engel,S01,x
b,no,,,,S01,`;

const material = (id: string): Material => ({
  id,
  kind: 'generic',
  category: 'insulation',
  name_de: id,
  name_en: id,
  sourceIds: [],
  notes: '',
});

describe('ecology', () => {
  const rows = parseCsv(CSV).map(ecologyFromRow);

  it('parses flags, GWP and labels', () => {
    const [, a] = rows[0]!;
    expect(a).toMatchObject({
      bioBased: true,
      gwpTotalA1A3_kgCO2e_m3: -80,
      labels: ['natureplus', 'Blauer Engel'],
    });
    expect(rows[1]![1].gwpTotalA1A3_kgCO2e_m3).toBeUndefined();
  });

  it('splits off the fossil part: total −80, biogenic −100 → fossil +20 (EN 15804+A2)', () => {
    expect(gwpFossilA1A3_kgCO2e_m3(rows[0]![1])).toBe(20);
  });

  it('joins rows to materials, filters by bio-based and rejects unknown ids', () => {
    const joined = withEcology([material('a'), material('b'), material('c')], rows);
    const catalogue = createCatalogue(joined, [], []);
    expect(catalogue.searchMaterials({ bioBased: true }).map((m) => m.id)).toEqual(['a']);
    expect(() => withEcology([material('a')], rows)).toThrow(/unknown material/);
  });

  it('every ecology row of the seed cites a known source', () => {
    const catalogue = seedCatalogue();
    for (const m of catalogue.materials)
      for (const id of m.ecology?.sourceIds ?? [])
        expect(catalogue.source(id), `${m.id}: ${id}`).toBeDefined();
  });
});

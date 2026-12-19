import { describe, expect, it } from 'vitest';
import { createCatalogue, extendCatalogue } from './catalogue';
import { seedCatalogue } from './seedCatalogue';
import type { Material } from './types';

const userEps: Material = {
  id: 'user-1',
  kind: 'user',
  category: 'insulation',
  name_de: 'Mein EPS',
  name_en: 'My EPS',
  lambda_W_mK: 0.031,
  sourceIds: ['user'],
  notes: '',
};

describe('catalogue queries', () => {
  const cat = seedCatalogue();

  it('finds products by name tokens, ignoring case and umlaut spelling', () => {
    const hits = cat.searchMaterials({ text: 'ytong pv 2-0,35' });
    expect(hits.map((m) => m.id)).toContain('xella-ytong-pv2-035-thermoplus');
    expect(cat.searchMaterials({ text: 'KLEMMROCK' })).toHaveLength(1);
    const multipor = cat.searchMaterials({ text: 'Mineraldämmplatte 042' });
    expect(multipor.map((m) => m.id)).toEqual(['xella-multipor-042']);
  });

  it('filters by category, kind and λ range', () => {
    const hits = cat.searchMaterials({ category: 'insulation', maxLambda_W_mK: 0.025 });
    expect(hits.length).toBeGreaterThan(0);
    for (const m of hits) {
      expect(m.category).toBe('insulation');
      expect(m.lambda_W_mK).toBeLessThanOrEqual(0.025);
    }
    expect(cat.searchMaterials({ kind: 'product', category: 'membrane' })).toHaveLength(2);
  });

  it('looks up by id', () => {
    expect(cat.material('eps-035')?.lambda_W_mK).toBe(0.036);
    expect(cat.window('generic-pvc-double-lowe-2002')?.Uw_W_m2K).toBe(1.5);
    expect(cat.material('nope')).toBeUndefined();
  });

  it('extends the catalogue with user products', () => {
    const ext = extendCatalogue(cat, [userEps]);
    expect(ext.material('user-1')?.name_de).toBe('Mein EPS');
    expect(ext.searchMaterials({ kind: 'user' })).toHaveLength(1);
    expect(cat.material('user-1')).toBeUndefined();
  });

  it('keeps the last entry on duplicate ids', () => {
    const c = createCatalogue([userEps, { ...userEps, name_de: 'neu' }], [], []);
    expect(c.materials).toHaveLength(1);
    expect(c.material('user-1')?.name_de).toBe('neu');
  });
});

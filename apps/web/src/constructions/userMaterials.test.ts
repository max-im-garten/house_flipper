import 'fake-indexeddb/auto';
import type { Material } from '@hf/materials-db';
import { set } from 'idb-keyval';
import { describe, expect, it, vi } from 'vitest';
import {
  clearUserMaterials,
  loadUserMaterials,
  parseUserMaterials,
  saveUserMaterials,
  serializeUserMaterials,
} from './userMaterials';

const mine: Material = {
  id: 'user-1',
  kind: 'user',
  category: 'insulation',
  name_de: 'Holzfaser vom Händler',
  name_en: 'Holzfaser vom Händler',
  lambda_W_mK: 0.04,
  mu: { min: 3, max: 5 },
  sourceIds: [],
  notes: 'Datenblatt 2025',
};

describe('user materials', () => {
  it('round-trips through IndexedDB and clears', async () => {
    expect(await loadUserMaterials()).toEqual([]);
    await saveUserMaterials([mine]);
    expect(await loadUserMaterials()).toEqual([mine]);
    await clearUserMaterials();
    expect(await loadUserMaterials()).toEqual([]);
  });

  it('exports and re-imports a file, rejecting foreign data', () => {
    expect(parseUserMaterials(serializeUserMaterials([mine]))).toEqual([mine]);
    expect(parseUserMaterials('{nope')).toBeUndefined();
    expect(parseUserMaterials('{"format":"other","materials":[]}')).toBeUndefined();
    const bad = serializeUserMaterials([{ ...mine, lambda_W_mK: -1 }]);
    expect(parseUserMaterials(bad)).toBeUndefined();
  });

  it('ignores corrupt stored data', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await set('house-flipper:user-materials', '{broken');
    expect(await loadUserMaterials()).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

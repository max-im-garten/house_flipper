import { extendCatalogue, seedCatalogue, type Catalogue, type Material } from '@hf/materials-db';
import { newId } from '@hf/model';
import { create } from 'zustand';
import { loadUserMaterials, saveUserMaterials } from './userMaterials';

interface CatalogueState {
  readonly userMaterials: readonly Material[];
  readonly catalogue: Catalogue;
  /** Loads user materials from IndexedDB once at start-up. */
  readonly init: () => Promise<void>;
  readonly addUserMaterial: (m: Omit<Material, 'id' | 'kind'>) => Material;
  readonly removeUserMaterial: (id: string) => void;
  /** Puts a removed product back under its old id, so constructions using it resolve again. */
  readonly restoreUserMaterial: (material: Material) => void;
  /** Adds imported materials (new ids, so nothing in the catalogue is overwritten). */
  readonly importUserMaterials: (materials: readonly Material[]) => void;
}

const build = (user: readonly Material[]) => extendCatalogue(seedCatalogue(), user);

/** Seed catalogue plus the user's own products (persisted in IndexedDB). */
export const useCatalogueStore = create<CatalogueState>()((set, get) => {
  const update = (userMaterials: readonly Material[]) => {
    set({ userMaterials, catalogue: build(userMaterials) });
    void saveUserMaterials(userMaterials);
  };
  return {
    userMaterials: [],
    catalogue: seedCatalogue(),
    init: async () => {
      const userMaterials = await loadUserMaterials();
      set({ userMaterials, catalogue: build(userMaterials) });
    },
    addUserMaterial: (m) => {
      const material: Material = { ...m, id: `user-${newId<'Material'>()}`, kind: 'user' };
      update([...get().userMaterials, material]);
      return material;
    },
    removeUserMaterial: (id) => update(get().userMaterials.filter((m) => m.id !== id)),
    restoreUserMaterial: (material) =>
      update([...get().userMaterials.filter((m) => m.id !== material.id), material]),
    importUserMaterials: (materials) =>
      update([
        ...get().userMaterials,
        ...materials.map((m) => ({ ...m, id: `user-${newId<'Material'>()}` })),
      ]),
  };
});

export const selectCatalogue = (s: CatalogueState): Catalogue => s.catalogue;

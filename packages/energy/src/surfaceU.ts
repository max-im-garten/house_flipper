import type { Surface } from '@hf/geometry';
import type { Catalogue } from '@hf/materials-db';
import { resolveConstruction, type Construction, type Project, type Storey } from '@hf/model';
import { computeConstruction } from './constructions/constructionResult';
import { effectiveOpeningU } from './constructions/effectiveOpeningU';

/**
 * U-value for doors without their own value: the GEG reference building's door,
 * GEG 2024 Anlage 1, outer doors (1.8 W/(m²K)).
 */
export const DEFAULT_DOOR_U_W_M2K = 1.8;

/** g⊥ of glazing without product data: double low-e glazing, DIN V 4108-6:2003 (table to verify). */
export const DEFAULT_WINDOW_G = 0.6;

/** Looks up U-values (and window g-values) of envelope surfaces; caches per construction. */
export function surfaceProperties(project: Project, catalogue: Catalogue) {
  const cache = new Map<Construction, number | undefined>();
  const uOf = (c: Construction | undefined): number | undefined => {
    if (!c) return undefined;
    if (!cache.has(c)) cache.set(c, computeConstruction(c, catalogue).u?.U_W_m2K);
    return cache.get(c);
  };
  const U = (storey: Storey, s: Surface): number | undefined => {
    const e = s.element;
    switch (e.type) {
      case 'wall': {
        const wall = storey.walls[e.wallId];
        return wall && uOf(resolveConstruction(project, { type: 'wall', wall }));
      }
      case 'opening': {
        const o = storey.openings[e.openingId];
        if (!o) return undefined;
        if (o.kind === 'door') return o.U_W_m2K ?? DEFAULT_DOOR_U_W_M2K;
        return effectiveOpeningU(o, (id) => catalogue.window(id)?.Uw_W_m2K);
      }
      default:
        return uOf(resolveConstruction(project, { type: e.type, storey }));
    }
  };
  const g = (storey: Storey, s: Surface): number | undefined => {
    if (s.element.type !== 'opening' || s.kind !== 'window') return undefined;
    const o = storey.openings[s.element.openingId];
    const product = o?.windowId === undefined ? undefined : catalogue.window(o.windowId);
    return product?.g_value ?? DEFAULT_WINDOW_G;
  };
  return { U, g };
}

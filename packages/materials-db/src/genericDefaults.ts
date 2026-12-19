import type { Material, MaterialCategory, MuRange } from './types';

/**
 * Generic specific heat capacities c [J/(kg K)] per material group, used only where the seed row
 * has no verified value. Source: DIN EN ISO 10456:2010 Table 3 (design values of building
 * materials): concrete, stone, plasters/renders, gypsum, asphalt and bitumen 1000; wood-based
 * panels (OSB, particleboard) 1700; air 1008; stainless steel 500; copper 380; textile floor
 * coverings 1300; timber 1600; ceramic tiles 840. Masonry units take the mineral-material value
 * 1000, which EN 1745 also uses for clay, calcium silicate, concrete and AAC masonry.
 * Insulation and soil have no single generic value there and stay unknown.
 */
const C_BY_CATEGORY: Partial<Record<MaterialCategory, number>> = {
  masonry: 1000,
  concrete: 1000,
  'mortar-plaster': 1000,
  screed: 1000,
  gypsum: 1000,
  'wood-based-board': 1700,
  roofing: 1000,
  'natural-stone': 1000,
  'air-layer': 1008,
};

const C_BY_ID: Readonly<Record<string, number>> = {
  'bitumen-sheet-bare': 1000,
  'asphalt-mastic-seal': 1000,
  'stainless-steel-7900': 500,
  'copper-8900': 380,
  'flooring-carpet-200': 1300,
  'flooring-parquet-hardwood-850': 1600,
  'flooring-tile-ceramic-2000': 840,
};

const VAPOUR_TIGHT: MuRange = { min: Infinity, max: Infinity };

/**
 * Generic μ where the seed has none. DIN EN ISO 10456:2010 Table 3: metals, glass and ceramic
 * tiles ∞ (vapour-tight); roof tiles clay 30/40, concrete 60/100; asphalt 50000; hardwood timber (700 kg/m³) 50/200; textile floor
 * coverings 5.
 */
const MU_BY_CATEGORY: Partial<Record<MaterialCategory, MuRange>> = {
  metal: VAPOUR_TIGHT,
  glass: VAPOUR_TIGHT,
};

const MU_BY_ID: Readonly<Record<string, MuRange>> = {
  'flooring-tile-ceramic-2000': VAPOUR_TIGHT,
  'screed-mastic-asphalt': { min: 50000, max: 50000 },
  'asphalt-mastic-seal': { min: 50000, max: 50000 },
  'flooring-parquet-hardwood-850': { min: 50, max: 200 },
  'flooring-carpet-200': { min: 5, max: 5 },
  'roof-tile-clay-2000': { min: 30, max: 40 },
  'roof-tile-concrete-2100': { min: 60, max: 100 },
};

/** Fills unknown c and μ with the generic ISO 10456 group values, marking their origin. */
export function withGenericDefaults(m: Material): Material {
  let out = m;
  if (out.c_J_kgK === undefined) {
    const c = C_BY_ID[m.id] ?? C_BY_CATEGORY[m.category];
    if (c !== undefined) out = { ...out, c_J_kgK: c, cOrigin: 'iso10456-generic' };
  }
  if (out.mu === undefined && out.sd_m === undefined) {
    const mu = MU_BY_ID[m.id] ?? MU_BY_CATEGORY[m.category];
    if (mu !== undefined) out = { ...out, mu, muOrigin: 'iso10456-generic' };
  }
  return out;
}

import type { Ecology } from './ecology';

export type MaterialCategory =
  | 'masonry'
  | 'insulation'
  | 'concrete'
  | 'mortar-plaster'
  | 'screed'
  | 'gypsum'
  | 'membrane'
  | 'wood-based-board'
  | 'metal'
  | 'natural-stone'
  | 'roofing'
  | 'flooring'
  | 'timber'
  | 'soil'
  | 'glass'
  | 'air-layer';

export const MATERIAL_CATEGORIES: readonly MaterialCategory[] = [
  'masonry',
  'insulation',
  'concrete',
  'mortar-plaster',
  'screed',
  'gypsum',
  'membrane',
  'wood-based-board',
  'metal',
  'natural-stone',
  'roofing',
  'flooring',
  'timber',
  'soil',
  'glass',
  'air-layer',
];

/** generic = DIN 4108-4 / ISO 10456 value, product = manufacturer data sheet, user = entered by the user. */
export type MaterialKind = 'generic' | 'product' | 'user';

/**
 * Water vapour diffusion resistance factor μ as a range. DIN 4108-4 prints pairs such as 5/10;
 * `min` is the wet-cup and `max` the dry-cup value. Vapour-tight materials (metals, glass) have
 * `max = Infinity` (DIN EN ISO 10456:2010 Table 3, "∞").
 */
export interface MuRange {
  readonly min: number;
  readonly max: number;
}

/** Where a filled-in value came from, when it is not the row's own source. */
export type ValueOrigin = 'seed' | 'iso10456-generic';

export interface Material {
  readonly id: string;
  readonly kind: MaterialKind;
  readonly category: MaterialCategory;
  readonly name_de: string;
  readonly name_en: string;
  readonly manufacturer?: string;
  /** Design thermal conductivity λ (Bemessungswert per DIN 4108-4). */
  readonly lambda_W_mK?: number;
  /** Declared value λ_D (products only; informative). */
  readonly lambdaDeclared_W_mK?: number;
  readonly rho_kg_m3?: number;
  readonly c_J_kgK?: number;
  readonly cOrigin?: ValueOrigin;
  readonly mu?: MuRange;
  readonly muOrigin?: ValueOrigin;
  /** Fixed equivalent air-layer thickness for foils/membranes whose thickness is not a design input. */
  readonly sd_m?: number;
  /** Thicknesses offered by the manufacturer. */
  readonly thicknesses_m?: readonly number[];
  readonly fireClass?: string;
  readonly sourceIds: readonly string[];
  readonly notes: string;
  /** Ecological data (EPD / ÖKOBAUDAT), when known. */
  readonly ecology?: Ecology;
}

export type WindowKind = 'generic' | 'product' | 'user';

export interface WindowProduct {
  readonly id: string;
  readonly kind: WindowKind;
  readonly description: string;
  readonly Uw_W_m2K?: number;
  readonly Ug_W_m2K?: number;
  readonly Uf_W_m2K?: number;
  readonly g_value?: number;
  readonly psiG_W_mK?: number;
  readonly frameMaterial: string;
  readonly sourceIds: readonly string[];
  readonly notes: string;
}

export interface Source {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly publisher: string;
  readonly kind: string;
  readonly accessed: string;
}

import type { Material, MaterialCategory, MaterialKind, Source, WindowProduct } from './types';

export interface MaterialQuery {
  /** Case-insensitive substring match on German/English name, manufacturer and id. */
  readonly text?: string;
  readonly category?: MaterialCategory;
  readonly kind?: MaterialKind;
  readonly maxLambda_W_mK?: number;
  readonly minLambda_W_mK?: number;
  /** Only materials with a λ (i.e. usable in a U-value calculation). */
  readonly hasLambda?: boolean;
  /** Only renewable / natural building materials (ecology.csv `bio_based = yes`). */
  readonly bioBased?: boolean;
}

/**
 * Read-only catalogue of materials, products and windows. The query API does not depend on how
 * the data is stored (today: in-memory arrays built from the seed CSVs plus user products).
 */
export interface Catalogue {
  readonly materials: readonly Material[];
  readonly windows: readonly WindowProduct[];
  readonly sources: readonly Source[];
  material(id: string): Material | undefined;
  window(id: string): WindowProduct | undefined;
  source(id: string): Source | undefined;
  searchMaterials(query: MaterialQuery): Material[];
}

/** Lower case with umlauts spelled out (ä → ae, ...), as the seed data spells them. */
const normalize = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function matches(m: Material, q: MaterialQuery): boolean {
  if (q.category !== undefined && m.category !== q.category) return false;
  if (q.kind !== undefined && m.kind !== q.kind) return false;
  if (q.bioBased && m.ecology?.bioBased !== true) return false;
  const lambda = m.lambda_W_mK;
  if (q.hasLambda && lambda === undefined) return false;
  if (q.maxLambda_W_mK !== undefined && (lambda === undefined || lambda > q.maxLambda_W_mK)) {
    return false;
  }
  if (q.minLambda_W_mK !== undefined && (lambda === undefined || lambda < q.minLambda_W_mK)) {
    return false;
  }
  if (q.text !== undefined && q.text.trim() !== '') {
    const hay = normalize([m.name_de, m.name_en, m.manufacturer ?? '', m.id].join(' '));
    return normalize(q.text)
      .split(/\s+/)
      .filter((t) => t !== '')
      .every((t) => hay.includes(t));
  }
  return true;
}

const byId = <T extends { readonly id: string }>(items: readonly T[]): Map<string, T> =>
  new Map(items.map((i) => [i.id, i]));

/** Builds a catalogue. Later entries win on duplicate ids (user products can shadow nothing else). */
export function createCatalogue(
  materials: readonly Material[],
  windows: readonly WindowProduct[],
  sources: readonly Source[],
): Catalogue {
  const materialMap = byId(materials);
  const windowMap = byId(windows);
  const sourceMap = byId(sources);
  const uniqueMaterials = [...materialMap.values()];
  return {
    materials: uniqueMaterials,
    windows: [...windowMap.values()],
    sources: [...sourceMap.values()],
    material: (id) => materialMap.get(id),
    window: (id) => windowMap.get(id),
    source: (id) => sourceMap.get(id),
    searchMaterials: (q) => uniqueMaterials.filter((m) => matches(m, q)),
  };
}

/** Returns a catalogue with extra (user) materials and windows added. */
export function extendCatalogue(
  base: Catalogue,
  materials: readonly Material[],
  windows: readonly WindowProduct[] = [],
): Catalogue {
  return createCatalogue(
    [...base.materials, ...materials],
    [...base.windows, ...windows],
    base.sources,
  );
}

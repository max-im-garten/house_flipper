import { muFromPair, parseMu, parseNumber, parseThicknesses_m, splitIds } from './parseValues';
import { MATERIAL_CATEGORIES, type Material, type MaterialCategory, type Source } from './types';
import type { WindowKind, WindowProduct } from './types';

type Row = Record<string, string>;

const optional = <K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } =>
  (value === undefined ? {} : { [key]: value }) as { [P in K]?: V };

function category(cell: string | undefined, id: string): MaterialCategory {
  const c = MATERIAL_CATEGORIES.find((k) => k === cell);
  if (!c) throw new Error(`seed row ${id}: unknown category "${cell ?? ''}"`);
  return c;
}

const thermal = (row: Row) => ({
  ...optional('rho_kg_m3', parseNumber(row['rho_kg_m3'])),
  ...optional('c_J_kgK', parseNumber(row['c_J_kgK'])),
  ...optional('sd_m', parseNumber(row['sd_m'])),
  ...optional('fireClass', row['fire_class'] || undefined),
});

/** One row of materials.csv → generic material. */
export function materialFromRow(row: Row): Material {
  const id = row['id'] ?? '';
  const c = parseNumber(row['c_J_kgK']);
  return {
    id,
    kind: 'generic',
    category: category(row['category'], id),
    name_de: row['name_de'] ?? id,
    name_en: row['name_en'] ?? id,
    ...optional('lambda_W_mK', parseNumber(row['lambda_W_mK'])),
    ...thermal(row),
    ...optional('cOrigin', c === undefined ? undefined : ('seed' as const)),
    ...optional('mu', muFromPair(row['mu_dry'], row['mu_wet'])),
    sourceIds: splitIds(row['source_ids']),
    notes: row['notes'] ?? '',
  };
}

/** One row of products.csv → product. The design value λ_B is used for calculations. */
export function productFromRow(row: Row): Material {
  const id = row['id'] ?? '';
  const name = `${row['manufacturer'] ?? ''} ${row['product'] ?? ''}`.trim();
  const c = parseNumber(row['c_J_kgK']);
  return {
    id,
    kind: 'product',
    category: category(row['category'], id),
    name_de: name,
    name_en: name,
    ...optional('manufacturer', row['manufacturer'] || undefined),
    ...optional('lambda_W_mK', parseNumber(row['lambda_B_W_mK'])),
    ...optional('lambdaDeclared_W_mK', parseNumber(row['lambda_D_W_mK'])),
    ...thermal(row),
    ...optional('cOrigin', c === undefined ? undefined : ('seed' as const)),
    ...optional('mu', parseMu(row['mu'])),
    ...optional('thicknesses_m', parseThicknesses_m(row['thicknesses_mm'])),
    sourceIds: splitIds(row['source_ids']),
    notes: row['notes'] ?? '',
  };
}

export function windowFromRow(row: Row): WindowProduct {
  const id = row['id'] ?? '';
  const kind: WindowKind = row['kind'] === 'product' ? 'product' : 'generic';
  return {
    id,
    kind,
    description: row['description'] ?? id,
    ...optional('Uw_W_m2K', parseNumber(row['Uw_W_m2K'])),
    ...optional('Ug_W_m2K', parseNumber(row['Ug_W_m2K'])),
    ...optional('Uf_W_m2K', parseNumber(row['Uf_W_m2K'])),
    ...optional('g_value', parseNumber(row['g_value'])),
    ...optional('psiG_W_mK', parseNumber(row['psi_g_W_mK'])),
    frameMaterial: row['frame_material'] ?? '',
    sourceIds: splitIds(row['source_ids']),
    notes: row['notes'] ?? '',
  };
}

export function sourceFromRow(row: Row): Source {
  return {
    id: row['id'] ?? '',
    title: row['title'] ?? '',
    url: row['url'] ?? '',
    publisher: row['publisher'] ?? '',
    kind: row['kind'] ?? '',
    accessed: row['accessed'] ?? '',
  };
}

import { parseMu, parseNumber, type Material, type MaterialCategory } from '@hf/materials-db';

export type FormKey = 'name' | 'manufacturer' | 'lambda' | 'rho' | 'c' | 'mu' | 'notes';
export const FORM_KEYS: readonly FormKey[] = [
  'name',
  'manufacturer',
  'lambda',
  'rho',
  'c',
  'mu',
  'notes',
];

const num = (text: string) => parseNumber(text.replace(',', '.'));

/** Builds a user material from the form; undefined if name or λ are missing/invalid. */
export function userMaterialFromForm(
  values: Readonly<Record<FormKey, string>>,
  category: MaterialCategory,
): Omit<Material, 'id' | 'kind'> | undefined {
  const lambda = num(values.lambda);
  const name = values.name.trim();
  if (name === '' || lambda === undefined || lambda <= 0) return undefined;
  const optional = (key: string, v: unknown) => (v === undefined ? {} : { [key]: v });
  return {
    category,
    name_de: name,
    name_en: name,
    ...optional('manufacturer', values.manufacturer.trim() || undefined),
    lambda_W_mK: lambda,
    ...optional('rho_kg_m3', num(values.rho)),
    ...optional('c_J_kgK', num(values.c)),
    ...optional('mu', parseMu(values.mu.replace(',', '.'))),
    sourceIds: [],
    notes: values.notes.trim(),
  };
}

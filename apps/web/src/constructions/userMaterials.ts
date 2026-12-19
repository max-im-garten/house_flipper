import { MATERIAL_CATEGORIES, type Material } from '@hf/materials-db';
import { del, get, set } from 'idb-keyval';
import { z } from 'zod';

const USER_MATERIALS_KEY = 'house-flipper:user-materials';
export const USER_MATERIALS_FORMAT = 'house-flipper-user-materials';

const positive = z.number().finite().positive();

const userMaterial = z.object({
  id: z.string().min(1),
  kind: z.literal('user'),
  category: z.enum(MATERIAL_CATEGORIES as [string, ...string[]]),
  name_de: z.string().min(1),
  name_en: z.string().min(1),
  manufacturer: z.string().optional(),
  lambda_W_mK: positive.optional(),
  rho_kg_m3: positive.optional(),
  c_J_kgK: positive.optional(),
  mu: z.object({ min: positive, max: positive }).optional(),
  sd_m: positive.optional(),
  sourceIds: z.array(z.string()),
  notes: z.string(),
});

const fileSchema = z.object({
  format: z.literal(USER_MATERIALS_FORMAT),
  materials: z.array(userMaterial),
});

/** Validates an exported user-materials file; undefined if it is not one. */
export function parseUserMaterials(text: string): Material[] | undefined {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return undefined;
  }
  const parsed = fileSchema.safeParse(json);
  return parsed.success ? (parsed.data.materials as Material[]) : undefined;
}

export function serializeUserMaterials(materials: readonly Material[]): string {
  return JSON.stringify({ format: USER_MATERIALS_FORMAT, materials }, null, 2);
}

export async function saveUserMaterials(materials: readonly Material[]): Promise<void> {
  await set(USER_MATERIALS_KEY, serializeUserMaterials(materials));
}

export async function loadUserMaterials(): Promise<Material[]> {
  const text: unknown = await get(USER_MATERIALS_KEY);
  if (typeof text !== 'string') return [];
  const materials = parseUserMaterials(text);
  if (!materials) console.warn('Ignoring corrupt user materials in IndexedDB');
  return materials ?? [];
}

export async function clearUserMaterials(): Promise<void> {
  await del(USER_MATERIALS_KEY);
}

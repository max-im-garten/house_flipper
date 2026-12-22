import { parseNumber, splitIds } from './parseValues';
import type { Material } from './types';

/**
 * Ecological data of a material or product, from an EPD per DIN EN 15804+A2 or an ÖKOBAUDAT
 * dataset (one `ecology.csv` row, joined by material id).
 */
export interface Ecology {
  /** Made mainly from renewable raw materials (plants, wood, wool), or clay/earth (Naturbaustoff). */
  readonly bioBased: boolean;
  /**
   * GWP-total of modules A1–A3 (manufacturing) per m³ [kg CO₂e/m³]. For bio-based materials it
   * includes the carbon taken up while growing, so it can be negative; that carbon is released
   * again at end of life (modules C3/C4), so the advisor shows the fossil part separately.
   */
  readonly gwpTotalA1A3_kgCO2e_m3?: number;
  /** GWP-biogenic of A1–A3 per m³ [kg CO₂e/m³]: the stored carbon (≤ 0), part of the total. */
  readonly gwpBiogenicA1A3_kgCO2e_m3?: number;
  /** Ecolabels from the source, e.g. natureplus, Blauer Engel, eco-INSTITUT. */
  readonly labels: readonly string[];
  readonly sourceIds: readonly string[];
  readonly notes: string;
}

/** GWP from fossil sources (and land use) in A1–A3 per m³: total minus biogenic (EN 15804+A2 §7.2.3). */
export function gwpFossilA1A3_kgCO2e_m3(e: Ecology): number | undefined {
  if (e.gwpTotalA1A3_kgCO2e_m3 === undefined) return undefined;
  return e.gwpTotalA1A3_kgCO2e_m3 - (e.gwpBiogenicA1A3_kgCO2e_m3 ?? 0);
}

type Row = Record<string, string>;

/** One row of ecology.csv → [material id, ecology]. */
export function ecologyFromRow(row: Row): readonly [string, Ecology] {
  const id = row['material_id'] ?? '';
  const flag = (row['bio_based'] ?? '').trim().toLowerCase();
  if (flag !== 'yes' && flag !== 'no')
    throw new Error(`ecology row ${id}: bio_based must be yes/no`);
  const total = parseNumber(row['gwp_total_a1a3_kgCO2e_m3']);
  const biogenic = parseNumber(row['gwp_biogenic_a1a3_kgCO2e_m3']);
  return [
    id,
    {
      bioBased: flag === 'yes',
      ...(total === undefined ? {} : { gwpTotalA1A3_kgCO2e_m3: total }),
      ...(biogenic === undefined ? {} : { gwpBiogenicA1A3_kgCO2e_m3: biogenic }),
      labels: splitIds(row['labels']),
      sourceIds: splitIds(row['source_ids']),
      notes: row['notes'] ?? '',
    },
  ];
}

/** Attaches ecology rows to their materials; throws on a row whose material does not exist. */
export function withEcology(
  materials: readonly Material[],
  rows: readonly (readonly [string, Ecology])[],
): Material[] {
  const byId = new Map(rows);
  const known = new Set(materials.map((m) => m.id));
  for (const [id] of rows)
    if (!known.has(id)) throw new Error(`ecology row ${id}: unknown material`);
  return materials.map((m) => {
    const ecology = byId.get(m.id);
    return ecology ? { ...m, ecology } : m;
  });
}

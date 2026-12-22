import type { Catalogue, Material, MaterialCategory } from '@hf/materials-db';
import type { Layer } from '@hf/model';

/** One capacitive cell of an element per m²: thermal resistance and heat capacity. */
export interface Cell {
  readonly thickness_m: number;
  readonly R_m2K_W: number;
  readonly C_J_m2K: number;
}

/**
 * Density used when the catalogue has none [kg/m³]. ASSUMPTION, not from a standard: typical
 * mid-range values (insulation 10–200 kg/m³ → 30; timber/boards ~500–700). Only the heat
 * capacity depends on it, and insulation contributes little; every use is reported.
 */
const FALLBACK_RHO_KG_M3: Partial<Record<MaterialCategory, number>> = {
  insulation: 30,
  timber: 500,
  'wood-based-board': 600,
  masonry: 1400,
  concrete: 2300,
  'mortar-plaster': 1400,
  screed: 2000,
  gypsum: 900,
  flooring: 800,
  'natural-stone': 2500,
  roofing: 2000,
};
const FALLBACK_RHO_DEFAULT_KG_M3 = 500;
/** c when even the ISO 10456 group fill-in is missing (insulation): 1000 J/(kgK), assumption. */
const FALLBACK_C_J_KGK = 1000;
/** Maximum cell thickness: keeps the step response of massive layers accurate at 1 h steps. */
const MAX_CELL_M = 0.05;
const MAX_CELLS_PER_LAYER = 8;

/** Materials whose density or heat capacity was assumed (reported to the user). */
export type AssumedMass = Set<string>;

function heatCapacity_J_m3K(m: Material, assumed: AssumedMass): number {
  if (m.category === 'air-layer' || m.category === 'membrane') return 0;
  if (m.rho_kg_m3 === undefined || m.c_J_kgK === undefined) assumed.add(m.id);
  const rho = m.rho_kg_m3 ?? FALLBACK_RHO_KG_M3[m.category] ?? FALLBACK_RHO_DEFAULT_KG_M3;
  return rho * (m.c_J_kgK ?? FALLBACK_C_J_KGK);
}

interface LayerProps {
  readonly thickness_m: number;
  /** Undefined for air layers and foils: their resistance comes from the U-value remainder. */
  readonly R_m2K_W: number | undefined;
  readonly C_J_m2K: number;
}

function layerProps(layer: Layer, cat: Catalogue, assumed: AssumedMass): LayerProps | undefined {
  const m = cat.material(layer.materialId);
  if (!m) return undefined;
  const part = layer.inhomogeneous && cat.material(layer.inhomogeneous.materialId);
  const f = part ? (layer.inhomogeneous?.fraction ?? 0) : 0;
  const rhoC =
    (1 - f) * heatCapacity_J_m3K(m, assumed) + (part ? f * heatCapacity_J_m3K(part, assumed) : 0);
  // Parallel paths for the inhomogeneous part (area-weighted λ); scaled to the U-value later.
  const lambda =
    m.lambda_W_mK === undefined
      ? undefined
      : (1 - f) * m.lambda_W_mK + f * (part?.lambda_W_mK ?? m.lambda_W_mK);
  const R =
    m.category === 'air-layer' || lambda === undefined ? undefined : layer.thickness_m / lambda;
  return { thickness_m: layer.thickness_m, R_m2K_W: R, C_J_m2K: rhoC * layer.thickness_m };
}

/**
 * Cells of an element (inside → outside) whose resistances add up to the element's own
 * R = 1/U − R_si − R_se, so the steady state matches the U-value used in stage 4 exactly.
 * Layers without λ (air layers, foils) share the part of R that the λ layers leave; if nothing
 * is left (or no such layer exists) all resistances are scaled.
 */
export function elementCells(
  layers: readonly Layer[],
  cat: Catalogue,
  R_layers_m2K_W: number,
  assumed: AssumedMass,
): Cell[] {
  const props = layers.flatMap((l) => layerProps(l, cat, assumed) ?? []);
  const known = props.reduce((s, p) => s + (p.R_m2K_W ?? 0), 0);
  const unknown = props.filter((p) => p.R_m2K_W === undefined).length;
  const remainder = R_layers_m2K_W - known;
  const useRemainder = unknown > 0 && remainder > 0;
  const scale = useRemainder || known <= 0 ? 1 : R_layers_m2K_W / known;
  return props.flatMap((p) => {
    const R =
      p.R_m2K_W === undefined ? (useRemainder ? remainder / unknown : 0) : p.R_m2K_W * scale;
    const n = Math.min(
      MAX_CELLS_PER_LAYER,
      Math.max(1, Math.ceil(p.thickness_m / MAX_CELL_M - 1e-9)),
    );
    return Array.from({ length: n }, () => ({
      thickness_m: p.thickness_m / n,
      R_m2K_W: R / n,
      C_J_m2K: p.C_J_m2K / n,
    }));
  });
}

/** Depth of each chain node (centre of each massive cell) from the inner surface [m]. */
export function nodeDepths_m(cells: readonly Cell[]): number[] {
  const depths: number[] = [];
  let x = 0;
  for (const c of cells) {
    if (c.C_J_m2K > 0) depths.push(x + c.thickness_m / 2);
    x += c.thickness_m;
  }
  return depths;
}

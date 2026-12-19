import type { Catalogue, Material, MaterialCategory } from '@hf/materials-db';
import { muForGlaser } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import type { ThermalLayer } from '@hf/physics';

/**
 * Categories treated as not capillary-active for the Glaser limit (0.5 instead of 1.0 kg/m²).
 * Insulation is included as a whole, which is on the safe side for wood-fibre or cellulose.
 */
const NON_CAPILLARY: ReadonlySet<MaterialCategory> = new Set([
  'insulation',
  'membrane',
  'metal',
  'glass',
  'roofing',
]);

export interface LayerConversion {
  readonly layers: readonly ThermalLayer[];
  /** Material ids that are not in the catalogue or have no λ/sd. */
  readonly problems: readonly string[];
}

function vapour(m: Material): Pick<ThermalLayer, 'mu' | 'sd_m'> {
  if (m.sd_m !== undefined) return { sd_m: m.sd_m };
  return m.mu ? { mu: muForGlaser(m.mu) } : {};
}

function toThermal(layer: Layer, m: Material, cat: Catalogue, problems: string[]): ThermalLayer {
  const base: ThermalLayer = {
    thickness_m: layer.thickness_m,
    ...vapour(m),
    capillaryActive: !NON_CAPILLARY.has(m.category),
  };
  if (m.category === 'air-layer') return { ...base, airLayer: layer.ventilation ?? 'unventilated' };
  if (m.lambda_W_mK === undefined && m.sd_m === undefined) problems.push(m.id);
  const withLambda = m.lambda_W_mK === undefined ? base : { ...base, lambda_W_mK: m.lambda_W_mK };
  const partId = layer.inhomogeneous?.materialId;
  if (!layer.inhomogeneous || partId === undefined) return withLambda;
  const part = cat.material(partId);
  if (part?.lambda_W_mK === undefined) {
    problems.push(partId);
    return withLambda;
  }
  return {
    ...withLambda,
    inhomogeneous: { lambda_W_mK: part.lambda_W_mK, fraction: layer.inhomogeneous.fraction },
  };
}

/** Maps a construction's layers to physics layers using the catalogue. */
export function toThermalLayers(layers: readonly Layer[], cat: Catalogue): LayerConversion {
  const problems: string[] = [];
  const out: ThermalLayer[] = [];
  for (const layer of layers) {
    const m = cat.material(layer.materialId);
    if (!m) problems.push(layer.materialId);
    else out.push(toThermal(layer, m, cat, problems));
  }
  return { layers: out, problems };
}

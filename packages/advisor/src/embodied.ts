import { gwpFossilA1A3_kgCO2e_m3, type Catalogue } from '@hf/materials-db';
import type { Layer } from '@hf/model';

/** Embodied CO₂ of added layers, manufacturing only (modules A1–A3). */
export interface EmbodiedCarbon {
  /** Fossil emissions of manufacturing [kg CO₂e] (GWP-total − GWP-biogenic). */
  readonly fossil_kgCO2e: number;
  /** Carbon stored in bio-based materials [kg CO₂e], ≤ 0; released again at end of life. */
  readonly stored_kgCO2e: number;
  /** Materials of the layers without GWP data (their share is missing from the sums). */
  readonly missing: readonly string[];
}

function parts(layer: Layer): { materialId: string; share: number }[] {
  const inh = layer.inhomogeneous;
  if (!inh) return [{ materialId: layer.materialId, share: 1 }];
  return [
    { materialId: layer.materialId, share: 1 - inh.fraction },
    { materialId: inh.materialId, share: inh.fraction },
  ];
}

/**
 * Sums GWP per m³ × volume over the layers' materials (volume = thickness × area × area share).
 * DIN EN 15804+A2 §7.2.3: GWP-total = fossil + biogenic + land use; fossil part = total − biogenic.
 */
export function embodiedCarbon(
  layers: readonly Layer[],
  area_m2: number,
  cat: Catalogue,
): EmbodiedCarbon {
  let fossil_kgCO2e = 0;
  let stored_kgCO2e = 0;
  const missing = new Set<string>();
  for (const layer of layers) {
    for (const { materialId, share } of parts(layer)) {
      const ecology = cat.material(materialId)?.ecology;
      const fossil = ecology && gwpFossilA1A3_kgCO2e_m3(ecology);
      if (!ecology || fossil === undefined) {
        missing.add(materialId);
        continue;
      }
      const volume_m3 = layer.thickness_m * area_m2 * share;
      fossil_kgCO2e += fossil * volume_m3;
      stored_kgCO2e += (ecology.gwpBiogenicA1A3_kgCO2e_m3 ?? 0) * volume_m3;
    }
  }
  return { fossil_kgCO2e, stored_kgCO2e, missing: [...missing] };
}

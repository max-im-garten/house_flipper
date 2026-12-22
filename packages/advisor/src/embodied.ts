import { gwpFossilA1A3_kgCO2e_m3, type Catalogue, type Ecology } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import { CARBON_PROXIES } from './carbonProxies';

/** Embodied CO₂ of added layers, manufacturing only (modules A1–A3). */
export interface EmbodiedCarbon {
  /** Emissions of manufacturing [kg CO₂e]: GWP-total without the carbon stored in the material. */
  readonly fossil_kgCO2e: number;
  /** Carbon stored in bio-based materials [kg CO₂e], ≤ 0; released again at end of life. */
  readonly stored_kgCO2e: number;
  /** Materials of the layers without GWP data (their share is missing from the sums). */
  readonly missing: readonly string[];
  /** Products counted with a generic dataset (no own EPD), see `CARBON_PROXIES`. */
  readonly generic: readonly string[];
}

interface PerM3 {
  readonly total: number;
  readonly biogenic: number;
  readonly generic: boolean;
}

const perM3 = (e: Ecology | undefined, scale: number): Omit<PerM3, 'generic'> | undefined => {
  const total = e?.gwpTotalA1A3_kgCO2e_m3;
  if (!e || total === undefined || gwpFossilA1A3_kgCO2e_m3(e) === undefined) return undefined;
  return { total: total * scale, biogenic: (e.gwpBiogenicA1A3_kgCO2e_m3 ?? 0) * scale };
};

/** GWP per m³ of a material: its own EPD values, else a density-scaled generic dataset. */
function gwpOf(materialId: string, cat: Catalogue): PerM3 | undefined {
  const m = cat.material(materialId);
  const own = perM3(m?.ecology, 1);
  if (own) return { ...own, generic: false };
  const proxy = CARBON_PROXIES[materialId];
  if (!proxy || m?.rho_kg_m3 === undefined) return undefined;
  const scaled = perM3(
    cat.material(proxy.genericId)?.ecology,
    m.rho_kg_m3 / proxy.genericRho_kg_m3,
  );
  return scaled && { ...scaled, generic: true };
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
 * DIN EN 15804+A2 §7.2.3: GWP-total = fossil + biogenic + land use. Only a negative GWP-biogenic
 * is carbon stored in the material; a positive one (e.g. packaging) is an emission and stays in
 * the emissions, so emissions = total − min(0, biogenic).
 */
export function embodiedCarbon(
  layers: readonly Layer[],
  area_m2: number,
  cat: Catalogue,
): EmbodiedCarbon {
  let fossil_kgCO2e = 0;
  let stored_kgCO2e = 0;
  const missing = new Set<string>();
  const generic = new Set<string>();
  for (const layer of layers) {
    for (const { materialId, share } of parts(layer)) {
      const gwp = gwpOf(materialId, cat);
      if (!gwp) {
        missing.add(materialId);
        continue;
      }
      if (gwp.generic) generic.add(materialId);
      const volume_m3 = layer.thickness_m * area_m2 * share;
      const stored = Math.min(0, gwp.biogenic);
      fossil_kgCO2e += (gwp.total - stored) * volume_m3;
      stored_kgCO2e += stored * volume_m3;
    }
  }
  return { fossil_kgCO2e, stored_kgCO2e, missing: [...missing], generic: [...generic] };
}

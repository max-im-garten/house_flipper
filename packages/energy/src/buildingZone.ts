import { buildingEnvelope, type SurfaceElement, type SurfaceKind } from '@hf/geometry';
import type { Catalogue } from '@hf/materials-db';
import { resolveConstruction, type Project, type Storey, type StoreyId } from '@hf/model';
import {
  DEFAULT_AIR_CHANGE_PER_H,
  THERMAL_BRIDGE_SURCHARGE_W_M2K,
  type BuildingZone,
  type EnvelopeElement,
} from '@hf/physics';
import { elementKey } from './elementKey';
import { missingU, type MissingU } from './missing';
import { surfaceProperties } from './surfaceU';

/** A_N = 0.32 m⁻¹ · V_e for residential buildings with storey heights of 2.5–3 m (GEG 2024 Gebäudenutzfläche; paragraph to verify). */
export const NET_FLOOR_AREA_PER_VOLUME_1_M = 0.32;

const HEAVY_CATEGORIES = new Set(['masonry', 'concrete', 'natural-stone']);

/** Heavy construction if the exterior walls contain masonry, concrete or stone (DIN V 4108-6 §5.5). */
function heatCapacity(project: Project, cat: Catalogue): 'light' | 'heavy' {
  const heavy = project.storeys.some((s) =>
    Object.values(s.walls).some(
      (wall) =>
        wall.kind === 'exterior' &&
        (resolveConstruction(project, { type: 'wall', wall })?.layers ?? []).some((l) =>
          HEAVY_CATEGORIES.has(cat.material(l.materialId)?.category ?? ''),
        ),
    ),
  );
  return heavy ? 'heavy' : 'light';
}

/** Model element behind a zone element (parallel to `zone.elements`). */
export interface ZoneElementSource {
  readonly key: string;
  readonly storeyId: StoreyId;
  readonly element: SurfaceElement;
  readonly kind: SurfaceKind;
}

export interface ZoneBuild {
  readonly zone: BuildingZone;
  /** Same order and length as `zone.elements`. */
  readonly sources: readonly ZoneElementSource[];
  readonly missing: readonly MissingU[];
}

/** The single heated zone of the building for the monthly balance. */
export function buildingZone(project: Project, cat: Catalogue): ZoneBuild {
  const envelope = buildingEnvelope(project.storeys);
  const props = surfaceProperties(project, cat);
  const storeyOf = new Map<string, Storey>(project.storeys.map((s) => [s.id, s]));
  const elements: EnvelopeElement[] = [];
  const sources: ZoneElementSource[] = [];
  const missing: MissingU[] = [];
  const perKey = new Map<string, number>();
  envelope.surfaces.forEach((s) => {
    const storey = storeyOf.get(s.storeyId);
    const U = storey && props.U(storey, s);
    if (!storey || U === undefined || s.other.type === 'room') {
      if (s.other.type !== 'room') missing.push(missingU(s));
      return;
    }
    const g = props.g(storey, s);
    const key = elementKey(s.storeyId, s.element);
    const n = perKey.get(key) ?? 0;
    perKey.set(key, n + 1);
    sources.push({ key, storeyId: s.storeyId, element: s.element, kind: s.kind });
    elements.push({
      // Several surfaces can belong to one element (split wall, roof planes): keep ids unique.
      id: `${key}#${n}`,
      kind: s.kind,
      area_m2: s.area_m2,
      U_W_m2K: U,
      boundary: s.other.type,
      tilt_deg: s.tilt_deg,
      ...(s.azimuth_deg === undefined ? {} : { azimuth_deg: s.azimuth_deg }),
      ...(g === undefined ? {} : { g_perp: g }),
    });
  });
  const vent = project.energy.ventilation;
  const zone: BuildingZone = {
    heatedVolume_m3: envelope.heatedVolume_m3,
    netFloorArea_m2: NET_FLOOR_AREA_PER_VOLUME_1_M * envelope.heatedVolume_m3,
    elements,
    thermalBridgeSurcharge_W_m2K: THERMAL_BRIDGE_SURCHARGE_W_M2K[project.energy.thermalBridge],
    airChange_per_h:
      vent.n50_per_h === undefined
        ? DEFAULT_AIR_CHANGE_PER_H.withoutTest
        : DEFAULT_AIR_CHANGE_PER_H.withTest,
    heatCapacity: heatCapacity(project, cat),
    ...(vent.kind === 'balanced' && vent.heatRecovery !== undefined
      ? { heatRecovery: vent.heatRecovery }
      : {}),
  };
  return { zone, sources, missing };
}

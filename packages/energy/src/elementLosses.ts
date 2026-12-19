import type { SurfaceElement, SurfaceKind } from '@hf/geometry';
import type { StoreyId } from '@hf/model';
import { transmissionCoefficient_W_K, type BuildingZone, type EnvelopeBoundary } from '@hf/physics';
import type { ZoneElementSource } from './buildingZone';

/** Transmission loss of one model element (all its envelope surfaces together). */
export interface ElementLoss {
  readonly key: string;
  readonly storeyId: StoreyId;
  readonly element: SurfaceElement;
  readonly kind: SurfaceKind;
  /** What the element borders (of its first envelope surface). */
  readonly boundary: EnvelopeBoundary;
  /** Plan azimuth of the outward normal (vertical elements; of the first surface). */
  readonly azimuth_deg: number | undefined;
  readonly area_m2: number;
  /** Area-weighted mean U-value without thermal bridge surcharge. */
  readonly U_W_m2K: number;
  /** F_x·U·A + ΔU_WB·A, summed over the surfaces: the element's share of H_T. */
  readonly H_W_K: number;
}

/**
 * Aggregates the zone's envelope elements per model element. H uses the very function of the
 * monthly balance (DIN V 4108-6:2003 Eq. (D.2)), so ΣH equals H_T exactly.
 */
export function elementLosses(
  zone: BuildingZone,
  sources: readonly ZoneElementSource[],
): readonly ElementLoss[] {
  const acc = new Map<string, { loss: ElementLoss; UA: number }>();
  zone.elements.forEach((e, i) => {
    const src = sources[i];
    if (!src) return;
    const H = transmissionCoefficient_W_K([e], zone.thermalBridgeSurcharge_W_m2K);
    const prev = acc.get(src.key);
    const area_m2 = (prev?.loss.area_m2 ?? 0) + e.area_m2;
    const UA = (prev?.UA ?? 0) + e.U_W_m2K * e.area_m2;
    acc.set(src.key, {
      UA,
      loss: {
        key: src.key,
        storeyId: src.storeyId,
        element: src.element,
        kind: src.kind,
        boundary: prev?.loss.boundary ?? e.boundary,
        azimuth_deg: prev ? prev.loss.azimuth_deg : e.azimuth_deg,
        area_m2,
        U_W_m2K: area_m2 > 0 ? UA / area_m2 : 0,
        H_W_K: (prev?.loss.H_W_K ?? 0) + H,
      },
    });
  });
  return [...acc.values()].map((a) => a.loss);
}

import type { Storey, WallId } from '@hf/model';
import type { OtherSide, Surface } from './envelopeTypes';

/** Window and door surfaces of a wall that faces `other`, with the wall's azimuth. */
export function openingSurfaces(
  storey: Storey,
  wallId: WallId,
  azimuth_deg: number,
  other: OtherSide,
): Surface[] {
  return Object.values(storey.openings)
    .filter((o) => o.wallId === wallId)
    .map((o) => ({
      kind: o.kind,
      storeyId: storey.id,
      element: { type: 'opening', openingId: o.id },
      area_m2: o.width_m * o.height_m,
      tilt_deg: 90,
      azimuth_deg,
      other,
    }));
}

/** Total area of a list of surfaces. */
export const totalArea_m2 = (surfaces: readonly Surface[]): number =>
  surfaces.reduce((s, x) => s + x.area_m2, 0);

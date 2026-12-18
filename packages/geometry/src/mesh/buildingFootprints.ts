import type { Storey, Vec2 } from '@hf/model';
import { offsetFace } from '../offsetPolygon';
import { enumerateFaces } from '../planarFaces';
import { signedArea_m2 } from '../polygon';

/** Bounded faces at or below this centre-line area are not rooms. */
const MIN_ROOM_AREA_M2 = 1e-9;

/**
 * Outer outline of each connected wall component that encloses at least one room: the outer face
 * of the outermost walls (centre line offset outward by half thickness), counter-clockwise.
 */
export function buildingFootprints(storey: Storey): Vec2[][] {
  const faces = enumerateFaces(storey);
  const withRoom = new Set(
    faces.filter((f) => f.signedArea_m2 > MIN_ROOM_AREA_M2).map((f) => f.componentKey),
  );
  return faces
    .filter((f) => f.signedArea_m2 <= MIN_ROOM_AREA_M2 && withRoom.has(f.componentKey))
    .map((f) => {
      const outline = offsetFace(f);
      return signedArea_m2(outline) < 0 ? outline.reverse() : outline;
    });
}

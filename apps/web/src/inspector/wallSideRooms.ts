import { pointInPolygon, type DetectedRoom } from '@hf/geometry';
import { add, length, scale, sub, wallLeft_m, type Storey, type Wall } from '@hf/model';

/** How far past the wall face the probe point lies. */
const PROBE_M = 0.05;

/**
 * Rooms on side A (first layer) and side B of a wall, probed just beyond each face at the
 * wall's middle. Side A is the left of the drawn line unless the wall is flipped; for exterior
 * walls the layout sync already puts the first layer on the room side.
 */
export function wallSideRooms(
  storey: Storey,
  rooms: readonly DetectedRoom[],
  wall: Wall,
): { readonly a: DetectedRoom | undefined; readonly b: DetectedRoom | undefined } {
  const s = storey.corners[wall.startId];
  const e = storey.corners[wall.endId];
  if (!s || !e) return { a: undefined, b: undefined };
  const d = sub(e, s);
  const len = length(d);
  if (len === 0) return { a: undefined, b: undefined };
  const normal = { x: -d.y / len, y: d.x / len };
  const mid = add(s, scale(d, 0.5));
  const at = (offset_m: number) =>
    rooms.find((r) => pointInPolygon(add(mid, scale(normal, offset_m)), r.inner));
  const left = at(wallLeft_m(wall) + PROBE_M);
  const right = at(-(wall.thickness_m - wallLeft_m(wall)) - PROBE_M);
  const aIsLeft =
    wall.kind === 'exterior' ? left !== undefined || right === undefined : !wall.flipSides;
  return aIsLeft ? { a: left, b: right } : { a: right, b: left };
}

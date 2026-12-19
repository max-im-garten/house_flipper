import type { Storey, Vec2 } from '@hf/model';
import { detectRooms, roomAt, type DetectedRoom } from '../rooms';
import { averageHeight_m } from './averageHeight';
import type { OtherSide, RoomEnvelope, Surface } from './envelopeTypes';
import { openingSurfaces, totalArea_m2 } from './openingSurfaces';
import { slopedArea_m2, storeyHeights, type StoreyHeights } from './storeyHeights';
import { azimuth_deg, verticalFaceArea_m2 } from './verticalFace';
import { wallSides, type RoomWallSide } from './wallSides';

interface Neighbours {
  readonly below: { storey: Storey; rooms: DetectedRoom[] } | undefined;
  readonly above: { storey: Storey; rooms: DetectedRoom[] } | undefined;
}

function otherRoom(side: RoomWallSide, all: readonly RoomWallSide[], storey: Storey): OtherSide {
  const other = all.find((s) => s.wallId === side.wallId && s.roomKey !== side.roomKey);
  return other
    ? { type: 'room', storeyId: storey.id, roomKey: other.roomKey }
    : { type: 'outdoor' };
}

function wallSurfaces(storey: Storey, h: StoreyHeights, side: RoomWallSide, other: OtherSide) {
  const [a, b] = side.inner;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  // The room is left of the side, so the outward normal points to its right.
  const azimuth = azimuth_deg({ x: (b.y - a.y) / len, y: -(b.x - a.x) / len });
  const openings =
    other.type === 'outdoor' ? openingSurfaces(storey, side.wallId, azimuth, other) : [];
  const gross = verticalFaceArea_m2(a, b, h.clear, h.breaks(a, b));
  const wall: Surface = {
    kind: 'wall',
    storeyId: storey.id,
    element: { type: 'wall', wallId: side.wallId },
    area_m2: Math.max(0, gross - totalArea_m2(openings)),
    tilt_deg: 90,
    azimuth_deg: azimuth,
    other,
  };
  return [wall, ...openings];
}

function roomBeside(level: Neighbours['below'], p: Vec2, fallback: OtherSide): OtherSide {
  const room = level && roomAt(level.rooms, p);
  return room && level ? { type: 'room', storeyId: level.storey.id, roomKey: room.key } : fallback;
}

function floorAndCeiling(storey: Storey, h: StoreyHeights, room: DetectedRoom, n: Neighbours) {
  const base = { storeyId: storey.id, tilt_deg: 0, area_m2: room.netArea_m2 };
  const floorOther: OtherSide = n.below
    ? roomBeside(n.below, room.labelPoint, { type: 'unheated' })
    : { type: 'ground' };
  const floor: Surface = { ...base, kind: 'floor', element: { type: 'floor' }, other: floorOther };
  if (h.roofPitch_deg !== undefined) {
    const area = slopedArea_m2(room.netArea_m2, h.roofPitch_deg);
    const roof: Surface = {
      ...base,
      kind: 'roof',
      element: { type: 'roof' },
      area_m2: area,
      tilt_deg: h.roofPitch_deg,
      other: { type: 'outdoor' },
    };
    return [floor, roof];
  }
  const ceilingOther = roomBeside(n.above, room.labelPoint, { type: 'unheated' });
  const ceiling: Surface = {
    ...base,
    kind: 'ceiling',
    element: { type: 'ceiling' },
    other: ceilingOther,
  };
  return [floor, ceiling];
}

function storeyRooms(storey: Storey, n: Neighbours): RoomEnvelope[] {
  const h = storeyHeights(storey);
  const sides = wallSides(storey).inner;
  return detectRooms(storey).map((room) => {
    const own = sides.filter((s) => s.roomKey === room.key);
    const walls = own.flatMap((s) => wallSurfaces(storey, h, s, otherRoom(s, sides, storey)));
    return {
      storeyId: storey.id,
      roomKey: room.key,
      metaId: room.metaId,
      netFloorArea_m2: room.netArea_m2,
      volume_m3: room.netArea_m2 * averageHeight_m(room.inner, h.clear),
      surfaces: [...walls, ...floorAndCeiling(storey, h, room, n)],
    };
  });
}

/**
 * Every room's surfaces in clear (inner) dimensions with what lies beyond them: another room,
 * outdoors, the ground or unheated space. Rooms above/below are matched at the label point.
 */
export function roomEnvelopes(storeys: readonly Storey[]): RoomEnvelope[] {
  const levels = storeys.map((storey) => ({ storey, rooms: detectRooms(storey) }));
  return storeys.flatMap((storey, i) =>
    storeyRooms(storey, { below: levels[i - 1], above: levels[i + 1] }),
  );
}

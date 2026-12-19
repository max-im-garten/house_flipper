import { produce } from 'immer';
import { newId } from './ids';
import type { RoomMeta, RoomMetaId, Storey } from './types';
import type { Vec2 } from './vec2';

/** Adds room metadata anchored at a point inside the room. */
export function addRoomMeta(
  storey: Storey,
  anchor: Vec2,
  name: string,
  use: RoomMeta['use'],
): { storey: Storey; id: RoomMetaId } {
  const id = newId<'RoomMeta'>();
  const next = produce(storey, (s) => {
    s.rooms[id] = { id, anchor: { x: anchor.x, y: anchor.y }, name, use };
  });
  return { storey: next, id };
}

export function updateRoomMeta(
  storey: Storey,
  id: RoomMetaId,
  patch: Partial<Pick<RoomMeta, 'name' | 'use' | 'anchor'>>,
): Storey {
  return produce(storey, (s) => {
    const room = s.rooms[id];
    if (room) Object.assign(room, patch);
  });
}

export function removeRoomMeta(storey: Storey, id: RoomMetaId): Storey {
  return produce(storey, (s) => {
    delete s.rooms[id];
  });
}

/** Sets the room's design indoor temperature; undefined returns to the default for its use. */
export function setRoomTargetTemp(
  storey: Storey,
  id: RoomMetaId,
  targetTemp_C: number | undefined,
): Storey {
  return produce(storey, (s) => {
    const room = s.rooms[id];
    if (!room) return;
    if (targetTemp_C === undefined) delete room.targetTemp_C;
    else room.targetTemp_C = targetTemp_C;
  });
}

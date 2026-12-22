import { produce, type Draft } from 'immer';
import type { EmitterId, NewRoomEmitter, RoomEmitter } from './emitterTypes';
import { newId } from './ids';
import type { RoomMeta, RoomMetaId, Storey } from './types';

function withEmitters(
  storey: Storey,
  metaId: RoomMetaId,
  edit: (list: RoomEmitter[]) => RoomEmitter[],
): Storey {
  return produce(storey, (s) => {
    const room: Draft<RoomMeta> | undefined = s.rooms[metaId];
    if (!room) return;
    const next = edit([...(room.emitters ?? [])]);
    // An empty list is removed so that rooms without emitters look like before stage 5.
    if (next.length === 0) delete room.emitters;
    else room.emitters = next;
  });
}

/** Adds a heat emitter to a room. Unknown rooms leave the storey unchanged. */
export function addRoomEmitter(
  storey: Storey,
  metaId: RoomMetaId,
  emitter: NewRoomEmitter,
): { storey: Storey; id: EmitterId } {
  const id = newId<'Emitter'>();
  const next = withEmitters(storey, metaId, (list) => [...list, { ...emitter, id } as RoomEmitter]);
  return { storey: next, id };
}

/** Replaces an emitter's data (its kind may change); the id stays. */
export function replaceRoomEmitter(
  storey: Storey,
  metaId: RoomMetaId,
  id: EmitterId,
  emitter: NewRoomEmitter,
): Storey {
  return withEmitters(storey, metaId, (list) =>
    list.map((e) => (e.id === id ? ({ ...emitter, id } as RoomEmitter) : e)),
  );
}

export function removeRoomEmitter(storey: Storey, metaId: RoomMetaId, id: EmitterId): Storey {
  return withEmitters(storey, metaId, (list) => list.filter((e) => e.id !== id));
}

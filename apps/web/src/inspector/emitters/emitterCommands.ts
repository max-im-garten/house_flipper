import type { DetectedRoom } from '@hf/geometry';
import {
  addRoomEmitter,
  addRoomMeta,
  removeRoomEmitter,
  replaceRoomEmitter,
  type EmitterId,
  type NewRoomEmitter,
  type RoomMeta,
} from '@hf/model';
import { i18n } from '../../i18n/setup';
import { useProjectStore } from '../../state/projectStore';
import { notifyUndoable } from '../../ui/toastStore';

/** Defaults for a new emitter of each kind (the user adjusts them in the row). */
export const NEW_EMITTER: Readonly<Record<NewRoomEmitter['kind'], NewRoomEmitter>> = {
  panelRadiator: { kind: 'panelRadiator', panelType: '22', height_m: 0.6, length_m: 1 },
  underfloor: { kind: 'underfloor', specificOutput_W_m2: 60, ratedFlow_C: 35, ratedReturn_C: 30 },
  other: { kind: 'other', Phi_n_W: 500, exponent_n: 1.3 },
};

/**
 * Adds an emitter to a room in one undo step; a room without metadata gets it first (anchored
 * at the label point, like a first name edit).
 */
export function addEmitter(
  room: DetectedRoom,
  meta: RoomMeta | undefined,
  emitter: NewRoomEmitter,
): void {
  const { applyToStorey, select } = useProjectStore.getState();
  let metaId = meta?.id;
  applyToStorey((s) => {
    let storey = s;
    if (metaId === undefined) {
      const created = addRoomMeta(s, room.labelPoint, i18n.t('room.unnamed'), 'other');
      storey = created.storey;
      metaId = created.id;
    }
    return addRoomEmitter(storey, metaId, emitter).storey;
  });
  if (!meta) select({ kind: 'room', key: room.key, metaId });
}

export function replaceEmitter(meta: RoomMeta, id: EmitterId, emitter: NewRoomEmitter): void {
  useProjectStore.getState().applyToStorey((s) => replaceRoomEmitter(s, meta.id, id, emitter));
}

export function removeEmitter(meta: RoomMeta, id: EmitterId): void {
  useProjectStore.getState().applyToStorey((s) => removeRoomEmitter(s, meta.id, id));
  notifyUndoable(i18n.t('deleted.emitter'));
}

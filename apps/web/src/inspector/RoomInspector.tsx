import type { DetectedRoom } from '@hf/geometry';
import { addRoomMeta, updateRoomMeta, type RoomMeta, type RoomUse, type Storey } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { formatArea, formatLength } from '../editor2d/lengthInput';
import { useProjectStore } from '../state/projectStore';
import { CommitInput, Field, inputClass, ReadOnly } from './fields';

const USES: readonly RoomUse[] = [
  'living',
  'bedroom',
  'kitchen',
  'bathroom',
  'hallway',
  'office',
  'storage',
  'technical',
  'other',
];

/** Edits a room's metadata, creating it (anchored at the label point) on first edit. */
function editRoomMeta(
  room: DetectedRoom,
  meta: RoomMeta | undefined,
  patch: Partial<Pick<RoomMeta, 'name' | 'use'>>,
  defaultName: string,
): void {
  const { applyToStorey, select } = useProjectStore.getState();
  if (meta) {
    applyToStorey((s) => updateRoomMeta(s, meta.id, patch));
    return;
  }
  let createdId: RoomMeta['id'] | undefined;
  applyToStorey((s) => {
    const r = addRoomMeta(s, room.labelPoint, patch.name ?? defaultName, patch.use ?? 'other');
    createdId = r.id;
    return r.storey;
  });
  select({ kind: 'room', key: room.key, metaId: createdId });
}

export function RoomInspector({
  storey,
  room,
}: {
  readonly storey: Storey;
  readonly room: DetectedRoom;
}) {
  const { t } = useTranslation();
  const meta = room.metaId ? storey.rooms[room.metaId] : undefined;
  const edit = (patch: Partial<Pick<RoomMeta, 'name' | 'use'>>) =>
    editRoomMeta(room, meta, patch, t('room.unnamed'));

  return (
    <div>
      <h2 className="mb-3 font-semibold">{t('room.title')}</h2>
      <Field label={t('room.name')}>
        <CommitInput
          key={room.key + (meta?.name ?? '')}
          value={meta?.name ?? ''}
          testId="room-name"
          onCommit={(name) => edit({ name })}
        />
      </Field>
      <Field label={t('room.use')}>
        <select
          className={inputClass}
          value={meta?.use ?? 'other'}
          onChange={(e) => edit({ use: e.target.value as RoomUse })}
        >
          {USES.map((u) => (
            <option key={u} value={u}>
              {t(`roomUse.${u}`)}
            </option>
          ))}
        </select>
      </Field>
      <ReadOnly
        label={t('room.netArea')}
        value={formatArea(room.netArea_m2)}
        testId="room-net-area"
      />
      <ReadOnly label={t('room.grossArea')} value={formatArea(room.grossArea_m2)} />
      <ReadOnly label={t('room.netPerimeter')} value={formatLength(room.netPerimeter_m)} />
    </div>
  );
}

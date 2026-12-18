import type { DetectedRoom } from '@hf/geometry';
import type { Storey } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { formatArea } from '../editor2d/lengthInput';
import { ReadOnly } from './fields';
import { RoofInspector } from './RoofInspector';

/** Summary of the active storey when nothing is selected. */
export function StoreyInspector({
  storey,
  rooms,
}: {
  readonly storey: Storey;
  readonly rooms: readonly DetectedRoom[];
}) {
  const { t } = useTranslation();
  const net = rooms.reduce((sum, r) => sum + r.netArea_m2, 0);
  return (
    <div>
      <h2 className="mb-3 font-semibold">{storey.name}</h2>
      <ReadOnly label={t('storey.rooms')} value={String(rooms.length)} testId="room-count" />
      <ReadOnly label={t('storey.walls')} value={String(Object.keys(storey.walls).length)} />
      <ReadOnly label={t('storey.netArea')} value={formatArea(net)} testId="storey-net-area" />
      <p className="mt-4 text-xs text-slate-500">{t('storey.help')}</p>
      <RoofInspector storey={storey} />
    </div>
  );
}

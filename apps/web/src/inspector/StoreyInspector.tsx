import type { DetectedRoom } from '@hf/geometry';
import type { Storey } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { ConstructionPanel } from '../constructions/ConstructionPanel';
import { UserMaterialsSection } from '../constructions/UserMaterialsSection';
import { selectProject, useProjectStore } from '../state/projectStore';
import { formatArea } from '../editor2d/lengthInput';
import { ReadOnly } from './fields';
import { RoofInspector } from './RoofInspector';

/** The next sensible step: draw walls, close the outline, or select something. */
function storeyHintKey(wallCount: number, roomCount: number): string {
  if (wallCount === 0) return 'storey.help';
  return roomCount === 0 ? 'storey.helpClose' : 'storey.helpSelect';
}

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
  const storeys = useProjectStore(selectProject).storeys;
  const isTop = storeys[storeys.length - 1]?.id === storey.id;
  return (
    <div>
      <h2 className="mb-3 font-semibold">{storey.name}</h2>
      <ReadOnly label={t('storey.rooms')} value={String(rooms.length)} testId="room-count" />
      <ReadOnly label={t('storey.walls')} value={String(Object.keys(storey.walls).length)} />
      <ReadOnly label={t('storey.netArea')} value={formatArea(net)} testId="storey-net-area" />
      <p className="mt-4 text-xs text-muted" data-testid="storey-hint">
        {t(storeyHintKey(Object.keys(storey.walls).length, rooms.length))}
      </p>
      <RoofInspector storey={storey} />
      <h3 className="mt-6 border-t border-slate-200 pt-4 font-semibold">{t('slab.floor')}</h3>
      <ConstructionPanel elementRef={{ type: 'floor', storeyId: storey.id }} />
      {isTop && !storey.roof && (
        <>
          <h3 className="mt-6 border-t border-slate-200 pt-4 font-semibold">{t('slab.ceiling')}</h3>
          <ConstructionPanel elementRef={{ type: 'ceiling', storeyId: storey.id }} />
        </>
      )}
      <UserMaterialsSection />
    </div>
  );
}

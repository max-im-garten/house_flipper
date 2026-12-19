import { useTranslation } from 'react-i18next';
import { PanelResizeHandle } from '../app/PanelResizeHandle';
import { useResizablePanel } from '../app/useResizablePanel';
import { ElementsPanel } from '../elements/ElementsPanel';
import { ConstructionsPanel } from '../constructions/ConstructionsPanel';
import { EnergyPanel } from '../energy/EnergyPanel';
import { MeasuresPanel } from '../measures/MeasuresPanel';
import { useRooms } from '../editor2d/useRooms';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';
import { OpeningInspector } from './OpeningInspector';
import { PanelTabs } from './PanelTabs';
import { RoomInspector } from './RoomInspector';
import { StoreyInspector } from './StoreyInspector';
import { WallInspector } from './WallInspector';

/** Right-hand panel showing properties of the current selection, or the storey summary. */
export function Inspector() {
  const { t } = useTranslation();
  const storey = useProjectStore(selectActiveStorey);
  const selection = useProjectStore((s) => s.selection);
  const rooms = useRooms(storey);
  const panel = useResizablePanel();
  const tab = useProjectStore((s) => s.panelTab);
  if (!storey) return null;
  const room = selection?.kind === 'room' ? rooms.find((r) => r.key === selection.key) : undefined;
  const wall = selection?.kind === 'wall' ? storey.walls[selection.id] : undefined;
  const opening = selection?.kind === 'opening' ? storey.openings[selection.id] : undefined;
  return (
    <div className="relative flex shrink-0" style={{ width: panel.width }}>
      <PanelResizeHandle width={panel.width} handleProps={panel.handleProps} />
      <aside
        className="w-full overflow-y-auto border-l border-slate-300 bg-white p-4 text-sm"
        data-testid="inspector"
      >
        <PanelTabs />
        {tab === 'energy' ? (
          <EnergyPanel />
        ) : tab === 'elements' ? (
          <ElementsPanel />
        ) : tab === 'measures' ? (
          <MeasuresPanel />
        ) : tab === 'constructions' ? (
          <ConstructionsPanel />
        ) : (
          <>
            {wall && <WallInspector storey={storey} wall={wall} />}
            {room && <RoomInspector storey={storey} room={room} />}
            {opening && <OpeningInspector opening={opening} />}
            {!wall && !room && !opening && <StoreyInspector storey={storey} rooms={rooms} />}
          </>
        )}
        <p className="mt-6 text-xs text-slate-400">{t('app.disclaimer')}</p>
      </aside>
    </div>
  );
}

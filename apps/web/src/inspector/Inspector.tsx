import { useTranslation } from 'react-i18next';
import { AdvisorPanel } from '../advisor/AdvisorPanel';
import { PanelResizeHandle } from '../app/PanelResizeHandle';
import { useResizablePanel } from '../app/useResizablePanel';
import { ElementsPanel } from '../elements/ElementsPanel';
import { ConstructionsPanel } from '../constructions/ConstructionsPanel';
import { EnergyPanel } from '../energy/EnergyPanel';
import { MeasuresPanel } from '../measures/MeasuresPanel';
import { SimulationPanel } from '../simulation/SimulationPanel';
import { useRooms } from '../editor2d/useRooms';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';
import { OpeningInspector } from './OpeningInspector';
import { PanelTabs } from './PanelTabs';
import { tabId, tabPanelId } from './panelTabIds';
import type { DetectedRoom } from '@hf/geometry';
import type { Storey } from '@hf/model';
import { CollapseButton, CollapsedPanel } from '../app/CollapsedPanel';
import { usePanelCollapsed } from '../app/usePanelCollapsed';
import { RoomInspector } from './RoomInspector';
import { StoreyInspector } from './StoreyInspector';
import { WallInspector } from './WallInspector';

/** The active tab's content; "Auswahl" shows the selected element or the storey summary. */
function TabContent(props: { readonly storey: Storey; readonly rooms: readonly DetectedRoom[] }) {
  const { storey, rooms } = props;
  const tab = useProjectStore((s) => s.panelTab);
  const selection = useProjectStore((s) => s.selection);
  if (tab === 'energy') return <EnergyPanel />;
  if (tab === 'elements') return <ElementsPanel />;
  if (tab === 'measures') return <MeasuresPanel />;
  if (tab === 'simulation') return <SimulationPanel />;
  if (tab === 'advisor') return <AdvisorPanel />;
  if (tab === 'constructions') return <ConstructionsPanel />;
  const room = selection?.kind === 'room' ? rooms.find((r) => r.key === selection.key) : undefined;
  const wall = selection?.kind === 'wall' ? storey.walls[selection.id] : undefined;
  const opening = selection?.kind === 'opening' ? storey.openings[selection.id] : undefined;
  return (
    <>
      {wall && <WallInspector storey={storey} wall={wall} />}
      {room && <RoomInspector storey={storey} room={room} />}
      {opening && <OpeningInspector opening={opening} />}
      {!wall && !room && !opening && <StoreyInspector storey={storey} rooms={rooms} />}
    </>
  );
}

/** Right-hand panel showing properties of the current selection, or the storey summary. */
export function Inspector() {
  const { t } = useTranslation();
  const storey = useProjectStore(selectActiveStorey);
  const rooms = useRooms(storey);
  const panel = useResizablePanel();
  const tab = useProjectStore((s) => s.panelTab);
  const [collapsed, setCollapsed] = usePanelCollapsed('right');
  if (!storey) return null;
  if (collapsed)
    return (
      <CollapsedPanel
        side="right"
        label={t('panel.title')}
        onOpen={() => setCollapsed(false)}
        testId="right-panel-open"
      />
    );
  return (
    <div className="relative flex shrink-0" style={{ width: panel.width }}>
      <PanelResizeHandle width={panel.width} handleProps={panel.handleProps} />
      <aside
        className="w-full overflow-y-auto border-l border-slate-300 bg-white p-4 text-sm"
        data-testid="inspector"
      >
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <PanelTabs />
          </div>
          <CollapseButton
            side="right"
            label={t('panel.title')}
            onClose={() => setCollapsed(true)}
            testId="right-panel-close"
          />
        </div>
        <div role="tabpanel" id={tabPanelId} aria-labelledby={tabId(tab)}>
          <TabContent storey={storey} rooms={rooms} />
        </div>
        <p className="mt-6 text-xs text-muted">{t('app.disclaimer')}</p>
      </aside>
    </div>
  );
}

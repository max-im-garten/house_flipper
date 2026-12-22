import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useProjectStore, type PanelTab } from '../state/projectStore';
import { tabId, tabPanelId } from './panelTabIds';

/** Two levels: the model (selection, constructions) and its analysis (energy, elements, measures). */
const GROUPS: readonly {
  readonly key: 'model' | 'analysis';
  readonly tabs: readonly PanelTab[];
}[] = [
  { key: 'model', tabs: ['selection', 'constructions'] },
  { key: 'analysis', tabs: ['energy', 'simulation', 'elements', 'measures', 'advisor'] },
];
const ORDER: readonly PanelTab[] = GROUPS.flatMap((g) => g.tabs);

/** Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation). */
function nextTab(current: PanelTab, key: string): PanelTab | undefined {
  const i = ORDER.indexOf(current);
  if (key === 'ArrowRight' || key === 'ArrowDown') return ORDER[(i + 1) % ORDER.length];
  if (key === 'ArrowLeft' || key === 'ArrowUp') return ORDER[(i - 1 + ORDER.length) % ORDER.length];
  if (key === 'Home') return ORDER[0];
  if (key === 'End') return ORDER[ORDER.length - 1];
  return undefined;
}

/** Tabs of the right-hand panel, grouped under "Modell" and "Analyse". */
export function PanelTabs() {
  const { t } = useTranslation();
  const tab = useProjectStore((s) => s.panelTab);
  const setTab = useProjectStore((s) => s.setPanelTab);
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const next = nextTab(tab, e.key);
    if (!next) return;
    e.preventDefault();
    setTab(next);
    list.current?.querySelector<HTMLElement>(`#${tabId(next)}`)?.focus();
  };
  return (
    <div ref={list} className="mb-4 border-b border-slate-200" role="tablist" onKeyDown={onKeyDown}>
      {GROUPS.map((g) => (
        <div key={g.key} className="flex items-baseline">
          <span className="w-13 shrink-0 text-[11px] tracking-wide text-muted uppercase">
            {t(`panel.group.${g.key}`)}
          </span>
          <div className="flex flex-wrap gap-x-0.5">
            {g.tabs.map((k) => (
              <button
                key={k}
                id={tabId(k)}
                type="button"
                role="tab"
                aria-selected={tab === k}
                aria-controls={tabPanelId}
                tabIndex={tab === k ? 0 : -1}
                data-testid={`panel-tab-${k}`}
                className={`-mb-px border-b-2 px-1.5 py-1 ${tab === k ? 'border-primary font-semibold' : 'border-transparent text-muted hover:text-slate-900'}`}
                onClick={() => setTab(k)}
              >
                {t(`panel.${k}`)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

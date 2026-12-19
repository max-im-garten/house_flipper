import { useTranslation } from 'react-i18next';
import { useProjectStore, type PanelTab } from '../state/projectStore';

const TABS: readonly PanelTab[] = ['selection', 'elements', 'measures', 'constructions', 'energy'];

/** Switches the right-hand panel: selection properties, element list, energy balance. */
export function PanelTabs() {
  const { t } = useTranslation();
  const tab = useProjectStore((s) => s.panelTab);
  const setTab = useProjectStore((s) => s.setPanelTab);
  return (
    <div className="mb-4 flex flex-wrap gap-x-1 border-b border-slate-200" role="tablist">
      {TABS.map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={tab === k}
          data-testid={`panel-tab-${k}`}
          className={`-mb-px border-b-2 px-2 py-1 ${tab === k ? 'border-sky-600 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          onClick={() => setTab(k)}
        >
          {t(`panel.${k}`)}
        </button>
      ))}
    </div>
  );
}

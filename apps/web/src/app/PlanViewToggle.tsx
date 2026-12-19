import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';
import { useUiStore, type PlanView } from '../state/uiStore';

const VIEWS: readonly PlanView[] = ['existing', 'measures'];

/** Bestand | Mit Maßnahmen: what the plan, the 3D model and the heatmap show. */
export function PlanViewToggle() {
  const { t } = useTranslation();
  const hasMeasures = useProjectStore((s) => s.history.present.measures.length > 0);
  const view = useUiStore((s) => s.planView);
  const setView = useUiStore((s) => s.setPlanView);
  if (!hasMeasures) return null;
  return (
    <div
      className="flex rounded border border-slate-300 text-sm"
      role="group"
      data-testid="plan-view"
    >
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          data-testid={`plan-view-${v}`}
          className={`px-3 py-1 ${view === v ? 'bg-emerald-700 text-white' : 'hover:bg-slate-100'}`}
          onClick={() => setView(v)}
        >
          {t(`planView.${v}`)}
        </button>
      ))}
    </div>
  );
}

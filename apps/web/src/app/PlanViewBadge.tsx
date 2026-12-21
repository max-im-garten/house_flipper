import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';

/** "Zeigt: Mit Maßnahmen" on a view, so the shown state is never ambiguous. */
export function PlanViewBadge({ position }: { readonly position: string }) {
  const { t } = useTranslation();
  const active = useProjectStore((s) => s.history.present.measures.some((m) => m.enabled));
  const view = useUiStore((s) => s.planView);
  if (!active || view !== 'measures') return null;
  return (
    <div
      className={`pointer-events-none absolute ${position} rounded bg-measure px-2 py-1 text-xs font-semibold text-white shadow`}
      data-testid="plan-view-badge"
    >
      {t('planView.badge')}
    </div>
  );
}

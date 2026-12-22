import { useTranslation } from 'react-i18next';
import { fmtInt } from '../energy/energyFormat';
import { useUiStore } from '../state/uiStore';
import { useRoadmap } from './useRoadmap';

/** Short roadmap in the "Beratung" tab: the planned measures as steps, and the print view. */
export function RoadmapSection() {
  const { t } = useTranslation();
  const steps = useRoadmap();
  const open = useUiStore((s) => s.setReportOpen);
  return (
    <section className="mb-3 rounded border border-sky-300 bg-sky-50/50 p-2" data-testid="roadmap">
      <h3 className="font-semibold">{t('advisor.roadmap.title')}</h3>
      {steps.length === 0 ? (
        <p className="text-xs text-muted">{t('advisor.roadmap.empty')}</p>
      ) : (
        <ol className="my-1 list-decimal pl-5 text-sm">
          {steps.map((s) => (
            <li key={s.measure.id} data-testid="roadmap-step">
              {s.measure.name}
              <span className="block text-xs text-muted">
                {t('advisor.roadmap.stepLine', {
                  cls: s.after.efficiencyClass,
                  eur: fmtInt(s.saved_EUR_a),
                  kWh: fmtInt(s.saved_kWh_a),
                })}
              </span>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        className="mt-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-xs hover:bg-slate-50"
        onClick={() => open(true)}
        data-testid="roadmap-open"
      >
        {t('advisor.roadmap.open')}
      </button>
    </section>
  );
}

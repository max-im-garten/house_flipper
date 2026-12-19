import { useTranslation } from 'react-i18next';
import { useUiStore } from '../state/uiStore';
import { OVERLAY_METRICS, type OverlayMetric } from './metricScales';
import { OverlayLegend } from './OverlayLegend';
import { useOverlay } from './useOverlay';

/** Floating heatmap control: metric picker and legend; `position` places it in its view. */
export function OverlayControl({ position }: { readonly position: string }) {
  const { t } = useTranslation();
  const metric = useUiStore((s) => s.overlayMetric);
  const setMetric = useUiStore((s) => s.setOverlayMetric);
  const data = useOverlay();
  return (
    <div
      className={`absolute ${position} rounded bg-white/95 p-2 text-xs shadow`}
      data-testid="overlay-control"
    >
      <label className="flex items-center gap-1">
        <span className="text-slate-500">{t('overlay.title')}</span>
        <select
          className="rounded border border-slate-300 px-1 py-0.5"
          value={metric}
          data-testid="overlay-metric"
          onChange={(e) => setMetric(e.target.value as OverlayMetric)}
        >
          {OVERLAY_METRICS.map((m) => (
            <option key={m} value={m}>
              {t(`overlay.metric.${m}`)}
            </option>
          ))}
        </select>
      </label>
      <OverlayLegend data={data} />
    </div>
  );
}

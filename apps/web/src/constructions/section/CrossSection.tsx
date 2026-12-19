import type { Catalogue } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import type { GlaserResult } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { useProjectStore, type SectionView } from '../../state/projectStore';
import { boundaryXs, CHART } from './sectionScale';
import { GlaserChart } from './GlaserChart';
import { SectionLegend } from './SectionLegend';
import { SectionLayers } from './SectionLayers';
import { TemperatureChart } from './TemperatureChart';

const VIEWS: readonly SectionView[] = ['temperature', 'glaser'];

/**
 * Cross-section of a construction (inside left). With a Glaser result it shows either the
 * winter temperature and dew point over the real thickness, or the Glaser diagram over sd.
 */
export function CrossSection(props: {
  readonly layers: readonly Layer[];
  readonly catalogue: Catalogue;
  readonly glaser: GlaserResult | undefined;
}) {
  const { t } = useTranslation();
  const view = useProjectStore((s) => s.sectionView);
  const setView = useProjectStore((s) => s.setSectionView);
  const glaser =
    props.glaser && props.glaser.interfaces.length === props.layers.length + 1
      ? props.glaser
      : undefined;
  return (
    <figure className="mb-3" data-testid="cross-section">
      <figcaption className="mb-1 flex items-center justify-between text-xs text-muted">
        <span>{t('construction.inside')}</span>
        {glaser ? (
          <span className="flex rounded border border-slate-300" role="group">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-2 py-0.5 ${view === v ? 'bg-slate-800 text-white' : 'hover:bg-slate-100'}`}
              >
                {t(`construction.section.view.${v}`)}
              </button>
            ))}
          </span>
        ) : (
          <span>{t('construction.sectionTitle')}</span>
        )}
        <span>{t('construction.outside')}</span>
      </figcaption>
      <div className="rounded border border-slate-300 bg-white">
        {!glaser && <LayersOnly layers={props.layers} catalogue={props.catalogue} />}
        {glaser && view === 'temperature' && (
          <TemperatureChart layers={props.layers} catalogue={props.catalogue} glaser={glaser} />
        )}
        {glaser && view === 'glaser' && (
          <GlaserChart layers={props.layers} catalogue={props.catalogue} glaser={glaser} />
        )}
      </div>
      {glaser && <SectionLegend view={view} condensation={glaser.planes.length > 0} />}
    </figure>
  );
}

/** Elements without a Glaser check (ground contact, between heated rooms): layers only. */
function LayersOnly(props: { readonly layers: readonly Layer[]; readonly catalogue: Catalogue }) {
  const { t } = useTranslation();
  const xs = boundaryXs(props.layers.map((l) => l.thickness_m));
  return (
    <svg
      role="img"
      aria-label={t('section.crossSectionLabel')}
      viewBox={`${CHART.x0} ${CHART.y0} ${CHART.x1 - CHART.x0} ${CHART.y1 - CHART.y0}`}
      preserveAspectRatio="none"
      className="h-14 w-full"
    >
      <SectionLayers layers={props.layers} xs={xs} catalogue={props.catalogue} />
    </svg>
  );
}

import { DESIGN_TEMPERATURE_SOURCE } from '@hf/climate';
import { useTranslation } from 'react-i18next';
import { EnergyResults } from './EnergyResults';
import { EnergyStatus } from './EnergyStatus';
import { EnvelopeSettings } from './EnvelopeSettings';
import { HeatingSettings } from './HeatingSettings';
import { MissingWarning } from './MissingWarning';
import { PriceSettings } from './PriceSettings';
import { SiteSettings } from './SiteSettings';
import { MeasuresComparison } from './MeasuresComparison';
import { useEnergyAnalysis, useMeasuresAnalysis } from './useEnergyAnalysis';

/** Energy tab: building-wide inputs and the energy balance results. */
export function EnergyPanel() {
  const { t } = useTranslation();
  const analysis = useEnergyAnalysis();
  const withMeasures = useMeasuresAnalysis();
  const hasBuilding = analysis.heatedVolume_m3 > 0;
  return (
    <div data-testid="energy-panel">
      <h2 className="mb-3 font-semibold">{t('energy.title')}</h2>
      {hasBuilding ? (
        <>
          <EnergyStatus analysis={analysis} />
          <MissingWarning missing={analysis.missing} />
          {withMeasures && (
            <>
              <h3 className="mb-2 font-semibold">{t('measures.energyTitle')}</h3>
              <MeasuresComparison before={analysis} after={withMeasures} />
            </>
          )}
          <EnergyResults analysis={analysis} after={withMeasures} />
        </>
      ) : (
        <p className="mb-3 text-muted" data-testid="energy-empty">
          {t('energy.empty')}
        </p>
      )}
      <SiteSettings site={analysis.site} />
      <EnvelopeSettings />
      <HeatingSettings />
      <PriceSettings />
      <details className="mt-4 text-xs text-muted">
        <summary className="cursor-pointer">{t('energy.sources.title')}</summary>
        <p className="mt-1">{t('energy.sources.method')}</p>
        <p className="mt-1">{analysis.site.region.source}</p>
        <p className="mt-1">{DESIGN_TEMPERATURE_SOURCE}</p>
        <p className="mt-1">{t('energy.sources.system')}</p>
      </details>
    </div>
  );
}

import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { classValue } from './classValue';
import { EfficiencyScale } from './EfficiencyScale';
import { fmtDec, fmtInt } from './energyFormat';

function Figure(props: {
  readonly label: string;
  readonly value: string;
  readonly sub?: string;
  readonly testId: string;
}) {
  return (
    <div className="min-w-0">
      <span className="block text-xs text-muted">{props.label}</span>
      <span className="block text-base font-semibold tabular-nums" data-testid={props.testId}>
        {props.value}
      </span>
      {props.sub && <span className="block text-xs text-muted tabular-nums">{props.sub}</span>}
    </div>
  );
}

/** What a homeowner wants first: efficiency class, energy, costs and heat load at a glance. */
export function EnergyHeadline(props: {
  readonly analysis: EnergyAnalysis;
  readonly after?: EnergyAnalysis | undefined;
}) {
  const { t } = useTranslation();
  const a = props.analysis;
  const system = a.local.system;
  return (
    <section
      className="mb-4 rounded-lg border border-border bg-surface-muted p-3"
      data-testid="energy-headline"
    >
      <EfficiencyScale {...classValue(a)} after={props.after && classValue(props.after)} />
      <div className="grid grid-cols-3 gap-2">
        <Figure
          label={t('elements.summary.finalEnergy')}
          value={`${fmtInt(system.finalEnergyTotal_kWh)}\u00A0kWh/a`}
          sub={`${fmtInt(system.finalEnergyTotal_kWh / a.netFloorArea_m2)}\u00A0kWh/m²`}
          testId="energy-headline-final"
        />
        <Figure
          label={t('elements.summary.costs')}
          value={`${fmtInt(system.costs_EUR)}\u00A0€/a`}
          testId="energy-headline-costs"
        />
        <Figure
          label={t('elements.summary.heatLoad')}
          value={a.heatLoad ? `${fmtDec(a.heatLoad.total_W / 1000, 1)}\u00A0kW` : '–'}
          {...(a.heatLoad ? {} : { sub: t('energy.headline.needsPostcode') })}
          testId="energy-headline-load"
        />
      </div>
      <p className="mt-2 text-xs text-muted">
        {t('energy.result.localClimate', { region: a.site.region.name })}
      </p>
    </section>
  );
}

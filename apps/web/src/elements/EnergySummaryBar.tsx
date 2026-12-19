import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { DeltaText } from '../energy/DeltaText';
import { useMeasuresAnalysis } from '../energy/useEnergyAnalysis';
import { delta, summarise } from './energySummary';

type NumericKey = 'finalEnergy_kWh' | 'costs_EUR' | 'H_T_prime_W_m2K' | 'heatLoad_W';

/** The compared figures: label key, value, format. Lower is better for all of them. */
const FIGURES: readonly {
  key: NumericKey;
  label: string;
  testId: string;
  format: (n: number) => string;
}[] = [
  {
    key: 'finalEnergy_kWh',
    label: 'finalEnergy',
    testId: 'summary-final',
    format: (n) => `${fmtInt(n)}\u00A0kWh/a`,
  },
  {
    key: 'costs_EUR',
    label: 'costs',
    testId: 'summary-costs',
    format: (n) => `${fmtInt(n)}\u00A0€/a`,
  },
  {
    key: 'H_T_prime_W_m2K',
    label: 'ht',
    testId: 'summary-ht',
    format: (n) => `${fmtDec(n, 2)}\u00A0W/(m²K)`,
  },
  {
    key: 'heatLoad_W',
    label: 'heatLoad',
    testId: 'summary-load',
    format: (n) => `${fmtDec(n / 1000, 1)}\u00A0kW`,
  },
];

function Figure(props: {
  readonly label: string;
  readonly value: string;
  readonly testId: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <span className="block text-xs text-slate-500">{props.label}</span>
      <span className="block font-semibold" data-testid={props.testId}>
        {props.value}
      </span>
      {props.children}
    </div>
  );
}

/** Headline figures of the existing building, and the change the enabled measures would bring. */
export function EnergySummaryBar({ analysis }: { readonly analysis: EnergyAnalysis }) {
  const { t } = useTranslation();
  const withMeasures = useMeasuresAnalysis();
  const now = summarise(analysis);
  const after = withMeasures && summarise(withMeasures);
  return (
    <section
      className="sticky -top-4 z-10 -mx-4 mb-3 border-b border-slate-200 bg-white px-4 pt-1 pb-2"
      data-testid="energy-summary"
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {FIGURES.map(({ key, label, testId, format }) => {
          const value = now[key];
          if (value === undefined) return null;
          return (
            <Figure
              key={key}
              label={t(`elements.summary.${label}`)}
              value={format(value)}
              testId={testId}
            >
              {after && (
                <span className="block">
                  {t('measures.withMeasures')}:{' '}
                  <DeltaText d={delta(after[key], value)} format={format} />
                </span>
              )}
            </Figure>
          );
        })}
        <Figure
          label={t('elements.summary.class')}
          value={
            after && after.efficiencyClass !== now.efficiencyClass
              ? `${now.efficiencyClass} → ${after.efficiencyClass}`
              : now.efficiencyClass
          }
          testId="summary-class"
        />
      </div>
    </section>
  );
}

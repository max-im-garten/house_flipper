import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { useBaselineStore } from './baselineStore';
import { delta, summarise, type Delta, type EnergySummary } from './energySummary';

/** Below this relative change a delta counts as "no change". */
const NEUTRAL_REL = 0.0005;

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
    format: (n) => `${fmtInt(n)} kWh/a`,
  },
  { key: 'costs_EUR', label: 'costs', testId: 'summary-costs', format: (n) => `${fmtInt(n)} €/a` },
  {
    key: 'H_T_prime_W_m2K',
    label: 'ht',
    testId: 'summary-ht',
    format: (n) => `${fmtDec(n, 2)} W/(m²K)`,
  },
  {
    key: 'heatLoad_W',
    label: 'heatLoad',
    testId: 'summary-load',
    format: (n) => `${fmtDec(n / 1000, 1)} kW`,
  },
];

function DeltaText(props: {
  readonly d: Delta | undefined;
  readonly format: (n: number) => string;
}) {
  const { d } = props;
  if (!d) return null;
  const neutral = d.rel === undefined ? d.abs === 0 : Math.abs(d.rel) < NEUTRAL_REL;
  const colour = neutral ? 'text-slate-400' : d.abs < 0 ? 'text-emerald-700' : 'text-red-700';
  const sign = d.abs > 0 ? '+' : d.abs < 0 ? '−' : '±';
  const rel = d.rel === undefined ? '' : ` (${sign}${fmtDec(Math.abs(d.rel) * 100, 1)} %)`;
  return (
    <span className={`block text-xs ${colour}`} data-testid="summary-delta">
      {sign}
      {props.format(Math.abs(d.abs))}
      {rel}
    </span>
  );
}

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

function PinControls({ now }: { readonly now: EnergySummary }) {
  const { t } = useTranslation();
  const { baseline, setBaseline } = useBaselineStore();
  return (
    <div className="mt-2 flex items-center gap-2 text-xs">
      <button
        type="button"
        className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-50"
        data-testid="summary-pin"
        onClick={() => setBaseline(now)}
      >
        {t('elements.summary.pin')}
      </button>
      {baseline && (
        <>
          <button
            type="button"
            className="text-sky-700 hover:underline"
            data-testid="summary-unpin"
            onClick={() => setBaseline(null)}
          >
            {t('elements.summary.unpin')}
          </button>
          <span className="text-slate-400">{t('elements.summary.pinnedHint')}</span>
        </>
      )}
    </div>
  );
}

/** Headline figures of the energy balance, with the change against the pinned state. */
export function EnergySummaryBar({ analysis }: { readonly analysis: EnergyAnalysis }) {
  const { t } = useTranslation();
  const baseline = useBaselineStore((s) => s.baseline);
  const now = summarise(analysis);
  const changedClass = baseline && baseline.efficiencyClass !== now.efficiencyClass;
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
              {baseline && <DeltaText d={delta(value, baseline[key])} format={format} />}
            </Figure>
          );
        })}
        <Figure
          label={t('elements.summary.class')}
          value={
            changedClass
              ? `${baseline.efficiencyClass} → ${now.efficiencyClass}`
              : now.efficiencyClass
          }
          testId="summary-class"
        />
      </div>
      <PinControls now={now} />
    </section>
  );
}

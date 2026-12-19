import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { delta, summarise, type EnergySummary } from '../elements/energySummary';
import { DeltaText } from './DeltaText';
import { fmtDec, fmtInt } from './energyFormat';

type NumericKey = 'finalEnergy_kWh' | 'costs_EUR' | 'H_T_prime_W_m2K' | 'heatLoad_W';

const ROWS: readonly { key: NumericKey; label: string; format: (n: number) => string }[] = [
  { key: 'finalEnergy_kWh', label: 'finalEnergy', format: (n) => `${fmtInt(n)}\u00A0kWh/a` },
  { key: 'costs_EUR', label: 'costs', format: (n) => `${fmtInt(n)}\u00A0€/a` },
  { key: 'H_T_prime_W_m2K', label: 'ht', format: (n) => `${fmtDec(n, 2)}\u00A0W/(m²K)` },
  { key: 'heatLoad_W', label: 'heatLoad', format: (n) => `${fmtDec(n / 1000, 1)}\u00A0kW` },
];

function Row(props: {
  readonly label: string;
  readonly before: string;
  readonly after: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-0.5 text-slate-500">{props.label}</td>
      <td className="text-right">{props.before}</td>
      <td className="text-right font-semibold">
        {props.after}
        <div>{props.children}</div>
      </td>
    </tr>
  );
}

/** Existing building vs. after the enabled measures, with the change. */
export function MeasuresComparison(props: {
  readonly before: EnergyAnalysis;
  readonly after: EnergyAnalysis;
}) {
  const { t } = useTranslation();
  const b: EnergySummary = summarise(props.before);
  const a: EnergySummary = summarise(props.after);
  return (
    <table className="mb-3 w-full text-sm" data-testid="measures-comparison">
      <thead className="text-xs text-slate-500">
        <tr>
          <th />
          <th className="text-right font-normal">{t('measures.before')}</th>
          <th className="text-right font-normal">{t('measures.after')}</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map(({ key, label, format }) => {
          const before = b[key];
          const after = a[key];
          if (before === undefined || after === undefined) return null;
          return (
            <Row
              key={key}
              label={t(`elements.summary.${label}`)}
              before={format(before)}
              after={format(after)}
            >
              <DeltaText d={delta(after, before)} format={format} />
            </Row>
          );
        })}
        <Row
          label={t('elements.summary.class')}
          before={b.efficiencyClass}
          after={a.efficiencyClass}
        />
      </tbody>
    </table>
  );
}

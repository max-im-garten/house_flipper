import type { RoadmapStep } from '@hf/advisor';
import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { fmtInt } from '../energy/energyFormat';
import { useEnergyAnalysis } from '../energy/useEnergyAnalysis';
import { selectProject, useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';
import { useRoadmap } from './useRoadmap';

const th = 'border-b border-slate-400 px-1 py-1 text-left font-semibold';
const td = 'border-b border-slate-200 px-1 py-1 align-top';
const num = `${td} text-right tabular-nums`;

function StateRow(props: { readonly label: string; readonly a: EnergyAnalysis }) {
  const s = props.a.local.system;
  return (
    <>
      <td className={td}>{props.label}</td>
      <td className={td}>{props.a.efficiencyClass}</td>
      <td className={num}>{fmtInt(s.finalEnergyTotal_kWh)}</td>
      <td className={num}>{fmtInt(s.costs_EUR)}</td>
      <td className={num}>{fmtInt(s.co2_kg)}</td>
    </>
  );
}

function Money(props: { readonly step: RoadmapStep }) {
  const { t } = useTranslation();
  const inv = props.step.investment;
  if (!inv)
    return (
      <td className={td} colSpan={2}>
        {t('advisor.report.noPrice')}
      </td>
    );
  return (
    <>
      <td className={num}>
        {inv.cost_min_EUR === inv.cost_max_EUR
          ? fmtInt(inv.cost_min_EUR)
          : `${fmtInt(inv.cost_min_EUR)}–${fmtInt(inv.cost_max_EUR)}`}
      </td>
      <td className={num}>{fmtInt(inv.funding_EUR)}</td>
    </>
  );
}

function StepsTable(props: {
  readonly baseline: EnergyAnalysis;
  readonly steps: readonly RoadmapStep[];
}) {
  const { t } = useTranslation();
  const heads = ['step', 'class', 'finalEnergy', 'costs', 'co2', 'saved', 'investment', 'funding'];
  return (
    <table className="w-full border-collapse text-[12px]" data-testid="report-table">
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h} className={th}>
              {t(`advisor.report.col.${h}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <StateRow label={t('advisor.report.bestand')} a={props.baseline} />
          <td className={td} colSpan={3} />
        </tr>
        {props.steps.map((s, i) => (
          <tr key={s.measure.id} data-testid="report-step">
            <StateRow label={`${i + 1}. ${s.measure.name}`} a={s.after} />
            <td className={num}>{fmtInt(s.saved_EUR_a)}</td>
            <Money step={s} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Totals(props: { readonly steps: readonly RoadmapStep[] }) {
  const { t } = useTranslation();
  const priced = props.steps.flatMap((s) => (s.investment ? [s.investment] : []));
  const sum = (f: (x: (typeof priced)[number]) => number) => priced.reduce((a, x) => a + f(x), 0);
  return (
    <p className="mt-2 text-[12px]">
      {t('advisor.report.totals', {
        min: fmtInt(sum((x) => x.cost_min_EUR)),
        max: fmtInt(sum((x) => x.cost_max_EUR)),
        funding: fmtInt(sum((x) => x.funding_EUR)),
        saved: fmtInt(props.steps.reduce((a, s) => a + s.saved_EUR_a, 0)),
      })}
      {priced.length < props.steps.length && ` ${t('advisor.report.partial')}`}
    </p>
  );
}

/** Printable renovation roadmap ("Sanierungsfahrplan"); the browser's print dialog makes the PDF. */
export function RoadmapReport() {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const baseline = useEnergyAnalysis();
  const steps = useRoadmap();
  const close = useUiStore((s) => s.setReportOpen);
  return (
    <div className="h-full overflow-auto bg-white print:h-auto print:overflow-visible">
      <div className="mx-auto max-w-[190mm] p-6 text-slate-900 print:p-0" data-testid="report">
        <div className="mb-4 flex gap-2 print:hidden">
          <button
            type="button"
            className="rounded border border-border px-3 py-1"
            onClick={() => close(false)}
          >
            {t('advisor.report.back')}
          </button>
          <button
            type="button"
            className="rounded bg-primary px-3 py-1 text-white"
            onClick={() => window.print()}
          >
            {t('advisor.report.print')}
          </button>
        </div>
        <h1 className="text-xl font-semibold">{t('advisor.roadmap.title')}</h1>
        <p className="mb-3 text-sm text-slate-600">
          {project.name}
          {project.energy.postcode && ` · ${project.energy.postcode}`} ·{' '}
          {new Date().toLocaleDateString(t('advisor.report.locale'))}
        </p>
        <StepsTable baseline={baseline} steps={steps} />
        <Totals steps={steps} />
        <h2 className="mt-4 text-sm font-semibold">{t('advisor.report.notesTitle')}</h2>
        <p className="text-[11px] text-slate-600">{t('advisor.report.method')}</p>
        <p className="text-[11px] text-slate-600">{t('advisor.report.sources')}</p>
        <p className="mt-1 text-[11px] text-slate-600">{t('advisor.disclaimer')}</p>
      </div>
    </div>
  );
}

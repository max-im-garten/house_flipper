import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';
import { fmtDec, fmtInt } from './energyFormat';
import { useEnergySettings } from './useEnergySettings';

type Tone = 'done' | 'todo' | 'info';

const TONE_CLASS: Record<Tone, string> = {
  done: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  todo: 'border-amber-300 bg-amber-50 text-amber-900',
  info: 'border-border bg-surface-muted text-slate-800',
};
const TONE_MARK: Record<Tone, string> = { done: '✓', todo: '!', info: '·' };

/** Opens a settings section of this tab and brings it into view. */
function reveal(sectionId: string): void {
  const el = document.getElementById(sectionId);
  if (!el) return;
  if (el instanceof HTMLDetailsElement) el.open = true;
  el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  el.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
}

function StatusItem(props: {
  readonly tone: Tone;
  readonly label: string;
  readonly detail: string;
  readonly onClick: () => void;
  readonly testId: string;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={props.onClick}
        className={`flex w-full items-baseline gap-1.5 rounded border px-2 py-1 text-left text-xs hover:brightness-95 ${TONE_CLASS[props.tone]}`}
        data-testid={props.testId}
        data-tone={props.tone}
      >
        <span aria-hidden className="w-3 shrink-0 text-center font-bold">
          {TONE_MARK[props.tone]}
        </span>
        <span className="font-semibold">{props.label}</span>
        <span className="min-w-0 truncate">{props.detail}</span>
      </button>
    </li>
  );
}

/** Whether every room's emitters cover its heat load at the current flow/return temperatures. */
function EmitterStatus({ analysis }: { readonly analysis: EnergyAnalysis }) {
  const { t } = useTranslation();
  const { energy } = useEnergySettings();
  const rooms = analysis.heatLoad?.rooms;
  if (!rooms) return null;
  const short = rooms.filter((r) => r.verdict === 'short').length;
  const none = rooms.filter((r) => r.verdict === 'none').length;
  const temps = { flow: energy.heating.flowTemp_C, ret: energy.heating.returnTemp_C };
  return (
    <StatusItem
      tone={short + none === 0 ? 'done' : 'todo'}
      label={t('energy.status.emitters')}
      detail={
        short + none === 0
          ? t('energy.status.emittersDone', temps)
          : t('energy.status.emittersShort', { short, none, ...temps })
      }
      onClick={() => reveal('energy-room-loads-section')}
      testId="energy-status-emitters"
    />
  );
}

/**
 * What the balance is based on and what is still missing: floor plan, U-values, location and
 * heating. Each item jumps to where it is edited.
 */
export function EnergyStatus({ analysis }: { readonly analysis: EnergyAnalysis }) {
  const { t } = useTranslation();
  const { energy } = useEnergySettings();
  const setPanelTab = useProjectStore((s) => s.setPanelTab);
  const missing_m2 = analysis.missing.reduce((sum, m) => sum + m.area_m2, 0);
  const located = analysis.site.matchedBy === 'postcode';
  return (
    <ul
      className="mb-3 grid gap-1"
      aria-label={t('energy.status.title')}
      data-testid="energy-status"
    >
      <StatusItem
        tone="done"
        label={t('energy.status.plan')}
        detail={t('energy.status.planDetail', {
          area: `${fmtInt(analysis.netFloorArea_m2)}\u00A0m²`,
        })}
        onClick={() => setPanelTab('selection')}
        testId="energy-status-plan"
      />
      <StatusItem
        tone={missing_m2 === 0 ? 'done' : 'todo'}
        label={t('energy.status.elements')}
        detail={
          missing_m2 === 0
            ? t('energy.status.elementsDone')
            : t('energy.status.elementsMissing', { area: `${fmtDec(missing_m2, 1)}\u00A0m²` })
        }
        onClick={() => setPanelTab('elements')}
        testId="energy-status-elements"
      />
      <StatusItem
        tone={located ? 'done' : 'todo'}
        label={t('energy.status.site')}
        detail={
          located ? (analysis.site.location ?? energy.postcode) : t('energy.status.siteMissing')
        }
        onClick={() => reveal('energy-site')}
        testId="energy-status-site"
      />
      <EmitterStatus analysis={analysis} />
      <StatusItem
        tone="info"
        label={t('energy.status.heating')}
        detail={t(`energy.generator.${energy.heating.generator.kind}`)}
        onClick={() => reveal('energy-heating')}
        testId="energy-status-heating"
      />
    </ul>
  );
}

import { fmtDec } from './energyFormat';
import type { Delta } from '../elements/energySummary';

/** Below this relative change a delta counts as "no change". */
const NEUTRAL_REL = 0.0005;

/** A change such as "−3.200 kWh/a (−15,0 %)"; green when lower (better), red when higher. */
export function DeltaText(props: {
  readonly d: Delta | undefined;
  readonly format: (n: number) => string;
}) {
  const { d } = props;
  if (!d) return null;
  const neutral = d.rel === undefined ? d.abs === 0 : Math.abs(d.rel) < NEUTRAL_REL;
  const colour = neutral ? 'text-slate-400' : d.abs < 0 ? 'text-emerald-700' : 'text-red-700';
  const sign = d.abs > 0 ? '+' : d.abs < 0 ? '−' : '±';
  const rel = d.rel === undefined ? '' : ` (${sign}${fmtDec(Math.abs(d.rel) * 100, 1)}\u00A0%)`;
  return (
    <span className={`text-xs ${colour}`} data-testid="summary-delta">
      {sign}
      {props.format(Math.abs(d.abs))}
      {rel}
    </span>
  );
}

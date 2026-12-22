import type { RoomCoverage } from '@hf/energy';
import type { TFunction } from 'i18next';
import { formatNumber } from '../format/numbers';

export type CoverageTone = 'good' | 'warning' | 'neutral';

/** "ausreichend (112 %)" / "zu knapp (78 %)" / "keine Heizfläche" with a tone for the colour. */
export function coverageText(
  c: Pick<RoomCoverage, 'coverage' | 'verdict'>,
  t: TFunction,
): { readonly text: string; readonly tone: CoverageTone } {
  const pct = `${formatNumber(Math.round((c.coverage ?? 0) * 100), 0)}\u00A0%`;
  switch (c.verdict) {
    case 'enough':
      return { text: t('emitter.coverage.enough', { pct }), tone: 'good' };
    case 'short':
      return { text: t('emitter.coverage.short', { pct }), tone: 'warning' };
    case 'none':
      return { text: t('emitter.coverage.none'), tone: 'warning' };
    case 'notNeeded':
      return { text: t('emitter.coverage.notNeeded'), tone: 'neutral' };
  }
}

export const COVERAGE_TONE_CLASS: Readonly<Record<CoverageTone, string>> = {
  good: 'text-emerald-800',
  warning: 'text-amber-800',
  neutral: 'text-muted',
};

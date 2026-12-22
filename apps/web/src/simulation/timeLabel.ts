import type { TFunction } from 'i18next';
import { numberLocale } from '../format/numbers';

/** "Tag 3, 14 Uhr" for short runs, "12. Jan., 14:00" for a year (no leap year). */
export function timeLabel(hour: number, kind: 'coldSnap' | 'year', t: TFunction): string {
  if (kind === 'coldSnap')
    return t('sim.dayHour', { day: Math.floor(hour / 24) + 1, hour: hour % 24 });
  const date = new Date(Date.UTC(2025, 0, 1) + hour * 3_600_000);
  return date.toLocaleString(numberLocale(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

import { i18n } from '../i18n/setup';

/** Joins a number and its unit so the unit never wraps onto its own line. */
export const NBSP = '\u00A0';

/** Number locale of the active UI language (German default). */
export const numberLocale = (): string => (i18n.language.startsWith('en') ? 'en-GB' : 'de-DE');

/** Locale-aware number with a fixed range of fraction digits. */
export function formatNumber(
  n: number,
  minDigits: number,
  maxDigits: number = minDigits,
  grouping = true,
): string {
  return n.toLocaleString(numberLocale(), {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
    useGrouping: grouping,
  });
}

/** "12,5 kWh/a" with a non-breaking space. */
export const withUnit = (value: string, unit: string): string => `${value}${NBSP}${unit}`;

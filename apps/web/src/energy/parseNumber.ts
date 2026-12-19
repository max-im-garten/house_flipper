/** Result of parsing an optional numeric field: a value, empty (use the default) or invalid. */
export type ParsedNumber = { readonly value: number | undefined } | 'invalid';

/** Parses German or English decimal input; empty text means "no value". */
export function parseOptionalNumber(text: string, min: number, max: number): ParsedNumber {
  const trimmed = text.trim();
  if (trimmed === '') return { value: undefined };
  const n = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return 'invalid';
  return { value: n };
}

/** Formats a number for an input field (German decimal comma, no grouping). */
export const toInput = (n: number | undefined, digits = 2): string =>
  n === undefined
    ? ''
    : n.toLocaleString('de-DE', { maximumFractionDigits: digits, useGrouping: false });

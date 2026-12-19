import type { MuRange } from './types';

/** Parses a decimal-point number; empty or non-numeric cells give undefined. */
export function parseNumber(cell: string | undefined): number | undefined {
  const t = (cell ?? '').trim();
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Parses a μ cell: a single number ("35000"), a wet/dry pair ("5/10") or a range ("130-250").
 * The pair order in the seed is not reliable (both 5/25 and 50/100 occur), so min/max are sorted.
 */
export function parseMu(cell: string | undefined): MuRange | undefined {
  const parts = (cell ?? '')
    .split(/[/-]/)
    .map((p) => parseNumber(p))
    .filter((n): n is number => n !== undefined);
  if (parts.length === 0) return undefined;
  return { min: Math.min(...parts), max: Math.max(...parts) };
}

/** Builds a μ range from the separate dry/wet columns of materials.csv. */
export function muFromPair(dry: string | undefined, wet: string | undefined): MuRange | undefined {
  const values = [parseNumber(dry), parseNumber(wet)].filter((n): n is number => n !== undefined);
  if (values.length === 0) return undefined;
  return { min: Math.min(...values), max: Math.max(...values) };
}

/** Parses a thickness list in mm ("60;80;100") into metres. Ranges ("30-40") are skipped. */
export function parseThicknesses_m(cell: string | undefined): number[] | undefined {
  const values = (cell ?? '')
    .split(';')
    .filter((p) => !p.includes('-'))
    .map((p) => parseNumber(p))
    .filter((n): n is number => n !== undefined)
    .map((mm) => mm / 1000);
  return values.length > 0 ? values : undefined;
}

export function splitIds(cell: string | undefined): string[] {
  return (cell ?? '')
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

/** Glaser per DIN 4108-3 uses the less favourable value; for the interior side that is the larger μ. */
export const muForGlaser = (mu: MuRange): number => mu.max;

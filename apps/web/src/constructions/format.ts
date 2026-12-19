/** German number formatting for physics values. */
export const fmt = (value: number, digits = 2): string =>
  value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const fmtCm = (m: number): string =>
  `${(m * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} cm`;

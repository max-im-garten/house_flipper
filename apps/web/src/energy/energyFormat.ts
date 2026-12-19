/** Rounded German number formatting for energy results. */
export const fmtInt = (n: number): string =>
  Math.round(n).toLocaleString('de-DE', { maximumFractionDigits: 0 });

export const fmtDec = (n: number, digits: number): string =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

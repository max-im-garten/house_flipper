import { formatNumber } from '../format/numbers';

/** Rounded number formatting for energy results (locale of the UI language). */
export const fmtInt = (n: number): string => formatNumber(Math.round(n), 0);

export const fmtDec = (n: number, digits: number): string => formatNumber(n, digits);

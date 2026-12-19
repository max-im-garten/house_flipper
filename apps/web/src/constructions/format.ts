import { formatNumber, withUnit } from '../format/numbers';

/** Number formatting for physics values (locale of the UI language). */
export const fmt = (value: number, digits = 2): string => formatNumber(value, digits);

export const fmtCm = (m: number): string => withUnit(formatNumber(m * 100, 0, 1), 'cm');

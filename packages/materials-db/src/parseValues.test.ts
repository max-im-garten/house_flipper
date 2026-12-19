import { describe, expect, it } from 'vitest';
import { muForGlaser, muFromPair, parseMu, parseNumber, parseThicknesses_m } from './parseValues';

describe('seed value parsing', () => {
  it('parses numbers and treats blanks as unknown', () => {
    expect(parseNumber('0.035')).toBe(0.035);
    expect(parseNumber('')).toBeUndefined();
    expect(parseNumber('n/a')).toBeUndefined();
  });

  it('parses μ as single value, wet/dry pair and range', () => {
    expect(parseMu('35000')).toEqual({ min: 35000, max: 35000 });
    expect(parseMu('5/10')).toEqual({ min: 5, max: 10 });
    expect(parseMu('130-250')).toEqual({ min: 130, max: 250 });
    expect(parseMu('')).toBeUndefined();
  });

  it('sorts the dry/wet columns and uses the larger μ for Glaser', () => {
    const mu = muFromPair('100', '50');
    expect(mu).toEqual({ min: 50, max: 100 });
    expect(muForGlaser(mu!)).toBe(100);
  });

  it('parses thickness lists in mm to metres and skips ranges', () => {
    expect(parseThicknesses_m('60;80;100')).toEqual([0.06, 0.08, 0.1]);
    expect(parseThicknesses_m('30-40')).toBeUndefined();
  });
});

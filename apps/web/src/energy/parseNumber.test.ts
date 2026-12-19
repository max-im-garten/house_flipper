import { describe, expect, it } from 'vitest';
import { parseOptionalNumber, toInput } from './parseNumber';

describe('parseOptionalNumber', () => {
  it('reads decimal comma and point', () => {
    expect(parseOptionalNumber('1,5', 0, 10)).toEqual({ value: 1.5 });
    expect(parseOptionalNumber(' 2.25 ', 0, 10)).toEqual({ value: 2.25 });
  });
  it('treats empty input as no value', () => {
    expect(parseOptionalNumber('  ', 0, 10)).toEqual({ value: undefined });
  });
  it('rejects text and values out of range', () => {
    expect(parseOptionalNumber('abc', 0, 10)).toBe('invalid');
    expect(parseOptionalNumber('-1', 0, 10)).toBe('invalid');
    expect(parseOptionalNumber('11', 0, 10)).toBe('invalid');
  });
});

describe('toInput', () => {
  it('formats with a decimal comma and without grouping', () => {
    expect(toInput(1234.5)).toBe('1234,5');
    expect(toInput(undefined)).toBe('');
  });
});

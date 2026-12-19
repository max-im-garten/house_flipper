import { describe, expect, it } from 'vitest';
import { formatArea, formatLength, parseLength_m } from './lengthInput';

describe('parseLength_m', () => {
  it.each([
    ['5.24', 5.24],
    ['5,24', 5.24],
    ['524 cm', 5.24],
    ['5240mm', 5.24],
    ['3 m', 3],
    [',5', 0.5],
  ])('parses %s', (text, expected) => {
    expect(parseLength_m(text)).toBeCloseTo(expected);
  });

  it.each(['', 'abc', '0', '-2', '5.2.4'])('rejects %s', (text) => {
    expect(parseLength_m(text)).toBeUndefined();
  });
});

describe('formatting', () => {
  it('uses German notation', () => {
    expect(formatLength(5.244)).toBe('5,24\u00A0m');
    expect(formatArea(73.5632)).toBe('73,56\u00A0m²');
  });
});

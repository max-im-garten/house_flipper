import { describe, expect, it } from 'vitest';
import { i18n } from '../i18n/setup';
import { formatNumber, NBSP, withUnit } from './numbers';

describe('number formatting', () => {
  it('follows the UI language and keeps units on the same line', async () => {
    expect(formatNumber(12345.678, 1)).toBe('12.345,7');
    expect(withUnit(formatNumber(3, 0), 'kW')).toBe(`3${NBSP}kW`);
    await i18n.changeLanguage('en');
    expect(formatNumber(12345.678, 1)).toBe('12,345.7');
    await i18n.changeLanguage('de');
  });
});

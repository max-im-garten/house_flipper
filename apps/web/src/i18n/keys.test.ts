import { describe, expect, it } from 'vitest';
import de from './de.json';
import en from './en.json';

function keyPaths(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keyPaths(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('i18n', () => {
  it('has the same keys in de and en', () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(de).sort());
  });
});

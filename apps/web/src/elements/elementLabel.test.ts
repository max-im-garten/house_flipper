import { describe, expect, it } from 'vitest';
import { compassKey } from './elementLabel';

describe('compassKey', () => {
  it('maps azimuths to the 8-point compass', () => {
    expect(compassKey(0)).toBe('N');
    expect(compassKey(22)).toBe('N');
    expect(compassKey(23)).toBe('NE');
    expect(compassKey(90)).toBe('E');
    expect(compassKey(180)).toBe('S');
    expect(compassKey(270)).toBe('W');
    expect(compassKey(350)).toBe('N');
    expect(compassKey(-90)).toBe('W');
  });
});

import type { OpeningId, StoreyId, WallId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { elementRefKey } from './elementRef';

const storeyId = 's1' as StoreyId;

describe('elementRefKey', () => {
  it('matches the keys of the energy analysis', () => {
    expect(elementRefKey({ type: 'wall', storeyId, wallId: 'w1' as WallId })).toBe('s1:wall:w1');
    expect(elementRefKey({ type: 'opening', storeyId, openingId: 'o1' as OpeningId })).toBe(
      's1:opening:o1',
    );
    expect(elementRefKey({ type: 'roof', storeyId })).toBe('s1:roof');
  });
});

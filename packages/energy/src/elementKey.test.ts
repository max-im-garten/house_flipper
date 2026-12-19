import type { OpeningId, StoreyId, WallId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { elementKey } from './elementKey';

const s = 's1' as StoreyId;

describe('elementKey', () => {
  it('builds keys per element type', () => {
    expect(elementKey(s, { type: 'wall', wallId: 'w1' as WallId })).toBe('s1:wall:w1');
    expect(elementKey(s, { type: 'opening', openingId: 'o1' as OpeningId })).toBe('s1:opening:o1');
    expect(elementKey(s, { type: 'floor' })).toBe('s1:floor');
    expect(elementKey(s, { type: 'ceiling' })).toBe('s1:ceiling');
    expect(elementKey(s, { type: 'roof' })).toBe('s1:roof');
  });
});

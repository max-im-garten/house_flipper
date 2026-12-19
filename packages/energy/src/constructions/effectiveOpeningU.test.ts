import type { Opening, OpeningId, WallId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { effectiveOpeningU } from './effectiveOpeningU';

const base: Opening = {
  id: 'o' as OpeningId,
  wallId: 'w' as WallId,
  kind: 'window',
  center_m: 1,
  width_m: 1,
  height_m: 1,
  sill_m: 0.9,
};
const uw = (id: string) => (id === 'win' ? 1.3 : undefined);

describe('effectiveOpeningU', () => {
  it('prefers the manual value, then the catalogue window', () => {
    expect(effectiveOpeningU(base, uw)).toBeUndefined();
    expect(effectiveOpeningU({ ...base, windowId: 'win' }, uw)).toBe(1.3);
    expect(effectiveOpeningU({ ...base, windowId: 'win', U_W_m2K: 0.9 }, uw)).toBe(0.9);
  });
});

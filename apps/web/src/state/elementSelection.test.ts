import type { StoreyId, WallId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import type { ElementRef } from './elementRef';
import { selectionKeys, toggled } from './elementSelection';

const storeyId = 's' as StoreyId;
const wall = (id: string): ElementRef => ({ type: 'wall', storeyId, wallId: id as WallId });

describe('toggled', () => {
  it('adds a new element and removes a selected one', () => {
    const one = toggled([], wall('a'));
    const two = toggled(one, wall('b'));
    expect([...selectionKeys(two)]).toEqual(['s:wall:a', 's:wall:b']);
    expect([...selectionKeys(toggled(two, wall('a')))]).toEqual(['s:wall:b']);
  });
});

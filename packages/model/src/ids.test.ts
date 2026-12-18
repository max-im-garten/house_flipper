import { describe, expect, it } from 'vitest';
import { newId } from './ids';

describe('newId', () => {
  it('creates unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newId<'Wall'>()));
    expect(ids.size).toBe(1000);
  });
});

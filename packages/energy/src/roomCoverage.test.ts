import type { EmitterId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { roomCoverage, type CoverageRoom } from './roomCoverage';

const room: CoverageRoom = {
  use: 'living',
  theta_int_C: 20,
  floorArea_m2: 20,
  emitters: [{ id: 'e' as EmitterId, kind: 'other', Phi_n_W: 2000, exponent_n: 1.3 }],
};

describe('room coverage', () => {
  it('is enough at 55/45 and too short at 45/35', () => {
    // 2000 W · 0.511 = 1022 W at 55/45; 2000 · 0.297 = 594 W at 45/35 (DIN EN 442-2, see heating tests)
    const at55 = roomCoverage(room, 1000, { flowTemp_C: 55, returnTemp_C: 45 });
    expect(at55.verdict).toBe('enough');
    expect(at55.coverage).toBeCloseTo(1.022, 2);
    const at45 = roomCoverage(room, 1000, { flowTemp_C: 45, returnTemp_C: 35 });
    expect(at45.verdict).toBe('short');
    expect(at45.coverage).toBeCloseTo(0.594, 2);
  });

  it('flags rooms without emitters and ignores rooms without load', () => {
    const bare = { ...room, emitters: [] };
    expect(roomCoverage(bare, 500, { flowTemp_C: 55, returnTemp_C: 45 }).verdict).toBe('none');
    expect(roomCoverage(bare, -50, { flowTemp_C: 55, returnTemp_C: 45 }).verdict).toBe('notNeeded');
  });
});

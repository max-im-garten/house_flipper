import { describe, expect, it } from 'vitest';
import { rect, storeyWithLoop } from './testing';
import { addRoomMeta, setRoomTargetTemp, updateRoomMeta } from './roomOps';

describe('room metadata', () => {
  const { storey, id } = addRoomMeta(
    storeyWithLoop(rect(4, 3)),
    { x: 2, y: 1.5 },
    'Bad',
    'bathroom',
  );

  it('renames and changes the use', () => {
    const next = updateRoomMeta(storey, id, { name: 'Gäste-WC', use: 'other' });
    expect(next.rooms[id]).toMatchObject({ name: 'Gäste-WC', use: 'other' });
  });

  it('sets and clears the target temperature', () => {
    const set = setRoomTargetTemp(storey, id, 22);
    expect(set.rooms[id]?.targetTemp_C).toBe(22);
    const cleared = setRoomTargetTemp(set, id, undefined);
    expect(cleared.rooms[id]).not.toHaveProperty('targetTemp_C');
  });
});

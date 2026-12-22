import { describe, expect, it } from 'vitest';
import { addRoomEmitter, removeRoomEmitter, replaceRoomEmitter } from './emitterOps';
import { addRoomMeta } from './roomOps';
import { projectSchema } from './projectSchema';
import { createProject } from './projectOps';
import { rect, storeyWithLoop } from './testing';
import type { RoomMetaId } from './types';

const base = addRoomMeta(storeyWithLoop(rect(4, 3)), { x: 2, y: 1.5 }, 'Wohnen', 'living');
const radiator = {
  kind: 'panelRadiator',
  panelType: '22',
  height_m: 0.6,
  length_m: 1.2,
} as const;

describe('room emitters', () => {
  it('adds, replaces and removes emitters', () => {
    const a = addRoomEmitter(base.storey, base.id, radiator);
    expect(a.storey.rooms[base.id]?.emitters).toEqual([{ ...radiator, id: a.id }]);
    const b = replaceRoomEmitter(a.storey, base.id, a.id, { ...radiator, length_m: 1.6 });
    expect(b.rooms[base.id]?.emitters?.[0]).toMatchObject({ id: a.id, length_m: 1.6 });
    const c = removeRoomEmitter(b, base.id, a.id);
    expect(c.rooms[base.id]).not.toHaveProperty('emitters');
  });

  it('leaves unknown rooms alone', () => {
    const r = addRoomEmitter(base.storey, 'nope' as RoomMetaId, radiator);
    expect(r.storey).toBe(base.storey);
  });

  it('validates emitters in the project schema', () => {
    const { storey } = addRoomEmitter(base.storey, base.id, {
      kind: 'underfloor',
      specificOutput_W_m2: 60,
      ratedFlow_C: 35,
      ratedReturn_C: 30,
    });
    const project = { ...createProject('P', 'EG'), storeys: [storey] };
    expect(projectSchema.safeParse(project).success).toBe(true);
    const bad = addRoomEmitter(base.storey, base.id, {
      kind: 'other',
      Phi_n_W: -5,
      exponent_n: 1.3,
    });
    expect(
      projectSchema.safeParse({ ...createProject('P', 'EG'), storeys: [bad.storey] }).success,
    ).toBe(false);
  });
});

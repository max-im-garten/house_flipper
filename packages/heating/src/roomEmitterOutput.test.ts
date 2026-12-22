import type { EmitterId, RoomEmitter } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { emitterOutput_W, roomEmitterOutput_W } from './roomEmitterOutput';

const id = 'e' as EmitterId;
const rated = { flow_C: 75, return_C: 65, room_C: 20, roomArea_m2: 12, bathroom: false };

describe('room emitter output', () => {
  it('panel radiator: catalogue output per metre times length', () => {
    const r: RoomEmitter = {
      id,
      kind: 'panelRadiator',
      panelType: '22',
      height_m: 0.6,
      length_m: 1.5,
    };
    expect(emitterOutput_W(r, rated)).toBeCloseTo(1340 * 1.5, 6);
  });

  it('other: rated output at 75/65/20, scaled with its exponent', () => {
    const towel: RoomEmitter = { id, kind: 'other', Phi_n_W: 600, exponent_n: 1.3 };
    // (29.72 / 49.83)^1.3 = 0.511, see emitterOutput.test.ts
    expect(emitterOutput_W(towel, { ...rated, flow_C: 55, return_C: 45 })).toBeCloseTo(306.6, 0);
  });

  it('underfloor defaults to the room area; bathrooms allow a higher limit', () => {
    const ufh: RoomEmitter = {
      id,
      kind: 'underfloor',
      specificOutput_W_m2: 150,
      ratedFlow_C: 45,
      ratedReturn_C: 35,
    };
    const c = { ...rated, flow_C: 45, return_C: 35 };
    expect(emitterOutput_W(ufh, c)).toBeCloseTo(1200, 0); // capped at 100 W/m² · 12 m²
    // 8.92 · 13^1.1 = 8.92 · 16.80 = 149.9 W/m²
    expect(emitterOutput_W(ufh, { ...c, bathroom: true })).toBeCloseTo(149.9 * 12, -1);
  });

  it('sums a room and ignores heights without a rating', () => {
    const list: RoomEmitter[] = [
      { id, kind: 'other', Phi_n_W: 500, exponent_n: 1.3 },
      { id, kind: 'panelRadiator', panelType: '22', height_m: 2, length_m: 1 },
    ];
    expect(roomEmitterOutput_W(list, rated)).toBeCloseTo(500, 6);
  });
});

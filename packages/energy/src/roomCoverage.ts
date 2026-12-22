import { roomEmitterOutput_W } from '@hf/heating';
import type { HeatingSystem, RoomEmitter, RoomUse } from '@hf/model';

/**
 * Whether a room's emitters cover its design heat load at the system's flow/return temperatures
 * (the per-room heat-pump check: a lower flow temperature shows which radiators get too small).
 * - `none`: the room needs heat but has no emitters.
 * - `short`: the emitters give less than the design heat load.
 * - `enough`: they give at least the design heat load.
 * - `notNeeded`: the room has no positive heat load (heated by its neighbours).
 */
export type CoverageVerdict = 'none' | 'short' | 'enough' | 'notNeeded';

export interface RoomCoverage {
  /** Emitter output at the current flow/return and the room's design temperature [W]. */
  readonly emitterOutput_W: number;
  /** Emitter output / design heat load; undefined without a positive load. */
  readonly coverage: number | undefined;
  readonly verdict: CoverageVerdict;
}

export interface CoverageRoom {
  readonly use: RoomUse;
  readonly theta_int_C: number;
  readonly floorArea_m2: number;
  readonly emitters: readonly RoomEmitter[];
}

/** Coverage of one room's design heat load by its emitters. */
export function roomCoverage(
  room: CoverageRoom,
  phi_HL_W: number,
  heating: Pick<HeatingSystem, 'flowTemp_C' | 'returnTemp_C'>,
): RoomCoverage {
  const emitterOutput_W = roomEmitterOutput_W(room.emitters, {
    flow_C: heating.flowTemp_C,
    return_C: heating.returnTemp_C,
    room_C: room.theta_int_C,
    roomArea_m2: room.floorArea_m2,
    bathroom: room.use === 'bathroom',
  });
  if (phi_HL_W <= 0) return { emitterOutput_W, coverage: undefined, verdict: 'notNeeded' };
  const coverage = emitterOutput_W / phi_HL_W;
  const verdict = room.emitters.length === 0 ? 'none' : coverage >= 1 ? 'enough' : 'short';
  return { emitterOutput_W, coverage, verdict };
}

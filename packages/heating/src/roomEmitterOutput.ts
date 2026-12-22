import type { RoomEmitter } from '@hf/model';
import { radiatorOutput_W } from './emitterOutput';
import { panelRadiatorRating } from './panelRadiatorCatalogue';
import { FLOOR_SURFACE_MAX_C, underfloorOutput_W } from './underfloorOutput';

/** Operating conditions of the emitters in one room. */
export interface EmitterConditions {
  readonly flow_C: number;
  readonly return_C: number;
  readonly room_C: number;
  /** Net floor area: default area of an underfloor loop. */
  readonly roomArea_m2: number;
  /** Bathrooms allow a warmer floor surface (DIN EN 1264-2 §4.1). */
  readonly bathroom: boolean;
}

/** Rated output at 75/65/20 and exponent of a radiator-like emitter, if known. */
export function emitterRating(e: RoomEmitter): { Phi_n_W: number; exponent_n: number } | undefined {
  if (e.kind === 'other') return { Phi_n_W: e.Phi_n_W, exponent_n: e.exponent_n };
  if (e.kind === 'underfloor') return undefined;
  const r = panelRadiatorRating(e.panelType, e.height_m);
  return r && { Phi_n_W: r.q_n_W_m * e.length_m, exponent_n: r.exponent_n };
}

/** Output of one emitter at the given conditions [W]; undefined if its type has no rating. */
export function emitterOutput_W(e: RoomEmitter, c: EmitterConditions): number | undefined {
  if (e.kind === 'underfloor') {
    const maxSurface_C = c.bathroom ? FLOOR_SURFACE_MAX_C.bathroom : FLOOR_SURFACE_MAX_C.occupied;
    return underfloorOutput_W(
      { ...e, area_m2: e.area_m2 ?? c.roomArea_m2 },
      c.flow_C,
      c.return_C,
      c.room_C,
      maxSurface_C,
    );
  }
  const r = emitterRating(e);
  return r && radiatorOutput_W(r.Phi_n_W, r.exponent_n, c.flow_C, c.return_C, c.room_C);
}

/** Sum of the room's emitter outputs [W]; emitters without a rating count as 0. */
export function roomEmitterOutput_W(
  emitters: readonly RoomEmitter[],
  c: EmitterConditions,
): number {
  return emitters.reduce((sum, e) => sum + (emitterOutput_W(e, c) ?? 0), 0);
}

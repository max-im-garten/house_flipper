import type { Id } from './ids';

/** Heat emitters ("Heizflächen") of a room (stage 5). Positions in the room are not modelled. */

export type EmitterId = Id<'Emitter'>;

/** Steel panel radiator types: panels (1–3) and convector sheets (0–3), e.g. 22 = two of each. */
export const PANEL_RADIATOR_TYPES = ['10', '11', '20', '21', '22', '33'] as const;
export type PanelRadiatorType = (typeof PANEL_RADIATOR_TYPES)[number];

export interface PanelRadiator {
  readonly id: EmitterId;
  readonly kind: 'panelRadiator';
  readonly panelType: PanelRadiatorType;
  readonly height_m: number;
  readonly length_m: number;
}

/** Underfloor heating loop; its output is given at its own design flow/return temperatures. */
export interface Underfloor {
  readonly id: EmitterId;
  readonly kind: 'underfloor';
  /** Heated floor area; without it the room's net floor area applies. */
  readonly area_m2?: number;
  /** Specific output at `ratedFlow_C` / `ratedReturn_C` and 20 °C room temperature. */
  readonly specificOutput_W_m2: number;
  readonly ratedFlow_C: number;
  readonly ratedReturn_C: number;
}

/** Any other emitter (towel radiator, convector, …) with its data-sheet values at 75/65/20. */
export interface OtherEmitter {
  readonly id: EmitterId;
  readonly kind: 'other';
  readonly label?: string;
  readonly Phi_n_W: number;
  readonly exponent_n: number;
}

export type RoomEmitter = PanelRadiator | Underfloor | OtherEmitter;

/** A new emitter without its id (the id is assigned by `addRoomEmitter`). */
export type NewRoomEmitter =
  Omit<PanelRadiator, 'id'> | Omit<Underfloor, 'id'> | Omit<OtherEmitter, 'id'>;

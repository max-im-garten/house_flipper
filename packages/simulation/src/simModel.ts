import type { SurfaceKind } from '@hf/geometry';
import type { RoomUse } from '@hf/model';
import type { Cell } from './layerCells';

/**
 * The building as the simulation sees it, independent of the floor-plan model: rooms (one
 * well-mixed air node each), opaque elements (layer chains), windows/doors (resistances).
 */
export interface SimModel {
  readonly rooms: readonly SimRoom[];
  readonly elements: readonly SimElement[];
  readonly openings: readonly SimOpening[];
}

export interface SimRoom {
  /** `${storeyId}:${roomKey}`, like the stage-4 heat-load rooms. */
  readonly id: string;
  readonly name: string | undefined;
  readonly use: RoomUse;
  readonly setpoint_C: number;
  readonly floorArea_m2: number;
  readonly volume_m3: number;
  /** Ventilation and infiltration as a conductance to the outdoor air [W/K]. */
  readonly ventilation_W_K: number;
  readonly internalGains_W: number;
  readonly heater: SimHeater | undefined;
}

export interface SimHeater {
  /** Output of the room's emitters at the system flow/return temperatures [W]. */
  readonly maxPower_W: number;
  /** Part of the output that goes into the floor slab (underfloor heating), 0 … 1. */
  readonly underfloorShare: number;
  /** True for a room without emitters: an ideal heater sized to its design heat load. */
  readonly ideal: boolean;
  /** Proportional band of the thermostat [K]; default THERMOSTAT_BAND_K. */
  readonly band_K?: number;
}

/** What is on the far side of an element or opening. */
export type FarSide =
  | { readonly type: 'room'; readonly roomId: string }
  | { readonly type: 'outdoor' }
  | { readonly type: 'ground' }
  | { readonly type: 'unheated'; readonly b_u: number };

export interface SimElement {
  /** Element key (`@hf/energy` elementKey) of the model element, for the UI. */
  readonly key: string;
  readonly kind: SurfaceKind;
  readonly roomId: string;
  readonly far: FarSide;
  readonly area_m2: number;
  /** Cells inside → outside, resistances without the surface resistances. */
  readonly cells: readonly Cell[];
  readonly Rsi_m2K_W: number;
  readonly Rse_m2K_W: number;
  /** Flat-rate thermal bridge conductance to the outdoor air ΔU_WB·A [W/K]. */
  readonly thermalBridge_W_K: number;
}

export interface SimOpening {
  readonly roomId: string;
  readonly far: FarSide;
  readonly area_m2: number;
  readonly U_W_m2K: number;
  readonly thermalBridge_W_K: number;
  /** Effective solar aperture F_F·F_S·F_W·g⊥·A [m²] and orientation, for windows. */
  readonly solar?: {
    readonly aperture_m2: number;
    readonly azimuth_deg: number;
    readonly tilt_deg: number;
  };
}

import type { OpeningId, RoomMetaId, StoreyId, WallId } from '@hf/model';

export type SurfaceKind = 'wall' | 'window' | 'door' | 'roof' | 'floor' | 'ceiling';

/** The model element a surface belongs to (for looking up its construction / U-value). */
export type SurfaceElement =
  | { readonly type: 'wall'; readonly wallId: WallId }
  | { readonly type: 'opening'; readonly openingId: OpeningId }
  | { readonly type: 'roof' }
  | { readonly type: 'floor' }
  | { readonly type: 'ceiling' };

/** What is on the other side of a surface. */
export type OtherSide =
  | { readonly type: 'outdoor' }
  | { readonly type: 'ground' }
  | { readonly type: 'unheated' }
  | { readonly type: 'room'; readonly storeyId: StoreyId; readonly roomKey: string };

export interface Surface {
  readonly kind: SurfaceKind;
  readonly storeyId: StoreyId;
  readonly element: SurfaceElement;
  readonly area_m2: number;
  /** 90 = vertical, 0 = horizontal. */
  readonly tilt_deg: number;
  /** Outward normal in plan: 0 = north, 90 = east, 180 = south, 270 = west (vertical surfaces). */
  readonly azimuth_deg?: number;
  readonly other: OtherSide;
}

/** Surfaces around one room, measured on the room side (clear dimensions). */
export interface RoomEnvelope {
  readonly storeyId: StoreyId;
  readonly roomKey: string;
  /** The room's name/use/temperature record, if the user created one. */
  readonly metaId: RoomMetaId | undefined;
  readonly netFloorArea_m2: number;
  readonly volume_m3: number;
  readonly surfaces: readonly Surface[];
}

/** The heated building's envelope, measured on the outside (external dimensions as in the GEG). */
export interface BuildingEnvelope {
  readonly surfaces: readonly Surface[];
  /** Gross heated volume V_e enclosed by the envelope. */
  readonly heatedVolume_m3: number;
}

import type { Id } from './ids';
import type { Vec2 } from './vec2';

export type CornerId = Id<'Corner'>;
export type WallId = Id<'Wall'>;
export type StoreyId = Id<'Storey'>;
export type RoomMetaId = Id<'RoomMeta'>;

/** A wall end point. Walls meet only at corners; crossing walls are split on insert. */
export interface Corner extends Vec2 {
  readonly id: CornerId;
}

/** TODO(stage-3): party walls, walls against unheated space or ground. */
export type WallKind = 'exterior' | 'interior';

/** A straight wall along its centre line between two corners. */
export interface Wall {
  readonly id: WallId;
  readonly startId: CornerId;
  readonly endId: CornerId;
  readonly thickness_m: number;
  readonly kind: WallKind;
}

export type RoomUse =
  | 'living'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'hallway'
  | 'office'
  | 'storage'
  | 'technical'
  | 'other';

/**
 * User data for a room. Room polygons are derived from walls (geometry package);
 * the metadata is attached to whichever detected room contains `anchor`.
 */
export interface RoomMeta {
  readonly id: RoomMetaId;
  readonly anchor: Vec2;
  readonly name: string;
  readonly use: RoomUse;
}

export interface Storey {
  readonly id: StoreyId;
  readonly name: string;
  /** Height of the finished floor above ground level. */
  readonly elevation_m: number;
  /** Floor-to-floor height. */
  readonly height_m: number;
  readonly corners: Readonly<Record<CornerId, Corner>>;
  readonly walls: Readonly<Record<WallId, Wall>>;
  readonly rooms: Readonly<Record<RoomMetaId, RoomMeta>>;
}

export const PROJECT_SCHEMA_VERSION = 1;

export interface Project {
  readonly schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  readonly name: string;
  /** Ordered bottom to top. */
  readonly storeys: readonly Storey[];
}

export const DEFAULT_WALL_THICKNESS_M: Readonly<Record<WallKind, number>> = {
  exterior: 0.365,
  interior: 0.115,
};

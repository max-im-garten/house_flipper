import type { RoomEmitter } from './emitterTypes';
import type { Measure } from './measureTypes';
import type { EnergySettings } from './energyTypes';
import type { Construction, ConstructionId, ElementKind } from './constructionTypes';
import type { Id } from './ids';
import type { Vec2 } from './vec2';

export type CornerId = Id<'Corner'>;
export type WallId = Id<'Wall'>;
export type StoreyId = Id<'Storey'>;
export type RoomMetaId = Id<'RoomMeta'>;
export type OpeningId = Id<'Opening'>;

/** A wall end point. Walls meet only at corners; crossing walls are split on insert. */
export interface Corner extends Vec2 {
  readonly id: CornerId;
}

/** TODO(stage-4): party walls, walls against unheated space or ground. */
export type WallKind = 'exterior' | 'interior';

/**
 * A straight wall between two corners. The drawn line is the construction's reference line
 * (Bezugslinie): exterior walls by default on their inner face. `left_m` is the part of the
 * thickness left of the line (looking from start to end); without it the wall is centred.
 */
export interface Wall {
  readonly id: WallId;
  readonly startId: CornerId;
  readonly endId: CornerId;
  readonly thickness_m: number;
  readonly kind: WallKind;
  /** Own construction; without it the project default for the wall kind applies. */
  readonly constructionId?: ConstructionId;
  /** Derived by the wall layout sync from the construction and the room side. */
  readonly left_m?: number;
  /** Interior walls: side A (first layer) faces right of the line instead of left. */
  readonly flipSides?: boolean;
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
  /** Design indoor temperature; without it the default for the room use applies. */
  readonly targetTemp_C?: number;
  /** Heat emitters in the room; without them the room has no (known) heating. */
  readonly emitters?: readonly RoomEmitter[];
}

export type OpeningKind = 'window' | 'door';

/** A window or door in a wall. Positions are measured along the wall's centre line. */
export interface Opening {
  readonly id: OpeningId;
  readonly wallId: WallId;
  readonly kind: OpeningKind;
  /** Distance from the wall's start corner to the centre of the opening, along the centre line. */
  readonly center_m: number;
  /** Clear width of the opening in the shell (Rohbaumaß). */
  readonly width_m: number;
  readonly height_m: number;
  /** Bottom edge above the storey's finished floor (0 for doors). */
  readonly sill_m: number;
  /** Window product from the catalogue (windows only). */
  readonly windowId?: string;
  /** Manually entered U-value of the window or door; wins over the catalogue product. */
  readonly U_W_m2K?: number;
  /** Doors: hinge at the jamb nearer the wall's end corner (default: nearer its start). */
  readonly hingeAtEnd?: boolean;
  /** Doors: leaf opens to the right of the wall's drawing direction (default: left). */
  readonly swingRight?: boolean;
}

export type RoofType = 'flat' | 'shed' | 'gable' | 'hip';

/**
 * Roof covering a storey. The roof is fitted to the storey's footprint (oriented bounding box
 * along `ridgeAngle_deg`). TODO(stage-7): roofs for L/T-shaped footprints.
 */
export interface Roof {
  readonly type: RoofType;
  /** Roof pitch; ignored for flat roofs. */
  readonly pitch_deg: number;
  /** Plan angle of the ridge (gable, hip) or of the eaves line (shed), from the plan x axis. */
  readonly ridgeAngle_deg: number;
  /** Height of the eaves line (top of the exterior walls) above the storey's finished floor. */
  readonly eavesHeight_m: number;
  /** Horizontal overhang beyond the outer wall face. */
  readonly overhang_m: number;
  /** Own construction; without it the project default roof construction applies. */
  readonly constructionId?: ConstructionId;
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
  readonly openings: Readonly<Record<OpeningId, Opening>>;
  /** Roof on top of this storey, or null if the next storey (or a flat ceiling) is on top. */
  readonly roof: Roof | null;
  /** Own construction of this storey's floor slab (ground floor or intermediate floor). */
  readonly floorConstructionId?: ConstructionId;
  /** Own construction of the ceiling; only used for the top storey without a roof. */
  readonly ceilingConstructionId?: ConstructionId;
}

export const PROJECT_SCHEMA_VERSION = 6;

export interface Project {
  readonly schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  readonly name: string;
  /** Ordered bottom to top. */
  readonly storeys: readonly Storey[];
  readonly constructions: Readonly<Record<ConstructionId, Construction>>;
  /** Construction used by elements without their own. */
  readonly defaultConstructions: Readonly<Partial<Record<ElementKind, ConstructionId>>>;
  readonly energy: EnergySettings;
  /** Planned refurbishment measures; the storeys stay the existing building (Bestand). */
  readonly measures: readonly Measure[];
}

export const DEFAULT_WALL_THICKNESS_M: Readonly<Record<WallKind, number>> = {
  exterior: 0.365,
  interior: 0.115,
};

/** Typical German shell dimensions (Rohbaumaße). */
export const DEFAULT_OPENING: Readonly<
  Record<OpeningKind, Omit<Opening, 'id' | 'wallId' | 'center_m' | 'kind'>>
> = {
  window: { width_m: 1.01, height_m: 1.385, sill_m: 0.9 },
  door: { width_m: 0.885, height_m: 2.01, sill_m: 0 },
};

export const DEFAULT_ROOF: Roof = {
  type: 'gable',
  pitch_deg: 35,
  ridgeAngle_deg: 0,
  eavesHeight_m: 1.0,
  overhang_m: 0.5,
};

import { produce } from 'immer';
import { newId } from './ids';
import {
  DEFAULT_OPENING,
  type Opening,
  type OpeningId,
  type OpeningKind,
  type Roof,
  type Storey,
  type WallId,
} from './types';
import { distance } from './vec2';

/** Minimum distance of an opening's edge from the wall's centre-line ends. */
export const OPENING_END_MARGIN_M = 0.05;

export function wallLength(storey: Storey, wallId: WallId): number {
  const wall = storey.walls[wallId];
  const a = wall && storey.corners[wall.startId];
  const b = wall && storey.corners[wall.endId];
  return a && b ? distance(a, b) : 0;
}

/**
 * Clamps the centre so the opening stays inside the wall. Returns undefined if the opening
 * is wider than the wall allows.
 */
export function clampCenter(
  storey: Storey,
  wallId: WallId,
  center_m: number,
  width_m: number,
): number | undefined {
  const min = OPENING_END_MARGIN_M + width_m / 2;
  const max = wallLength(storey, wallId) - min;
  if (max < min) return undefined;
  return Math.min(max, Math.max(min, center_m));
}

/** True if `o` overlaps another opening on the same wall. */
export function overlapsOtherOpening(
  storey: Storey,
  o: Omit<Opening, 'id'> & { id?: OpeningId },
): boolean {
  return Object.values(storey.openings).some(
    (other) =>
      other.id !== o.id &&
      other.wallId === o.wallId &&
      Math.abs(other.center_m - o.center_m) < (other.width_m + o.width_m) / 2,
  );
}

/**
 * Adds a window or door with default dimensions at (about) `center_m` along the wall.
 * Returns the unchanged storey and undefined id if it doesn't fit.
 */
export function addOpening(
  storey: Storey,
  wallId: WallId,
  kind: OpeningKind,
  center_m: number,
): { storey: Storey; id: OpeningId | undefined } {
  const dims = DEFAULT_OPENING[kind];
  const center = clampCenter(storey, wallId, center_m, dims.width_m);
  if (center === undefined) return { storey, id: undefined };
  const candidate = { wallId, kind, center_m: center, ...dims };
  if (overlapsOtherOpening(storey, candidate)) return { storey, id: undefined };
  const id = newId<'Opening'>();
  return {
    storey: produce(storey, (s) => {
      s.openings[id] = { id, ...candidate };
    }),
    id,
  };
}

/** Updates an opening; the change is rejected (storey returned unchanged) if the result doesn't fit. */
export function updateOpening(
  storey: Storey,
  id: OpeningId,
  patch: Partial<
    Pick<
      Opening,
      'center_m' | 'width_m' | 'height_m' | 'sill_m' | 'kind' | 'hingeAtEnd' | 'swingRight'
    >
  >,
): Storey {
  const current = storey.openings[id];
  if (!current) return storey;
  const next = { ...current, ...patch };
  const center = clampCenter(storey, next.wallId, next.center_m, next.width_m);
  if (center === undefined || next.height_m <= 0 || next.sill_m < 0) return storey;
  const fitted = { ...next, center_m: center };
  if (overlapsOtherOpening(storey, fitted)) return storey;
  return produce(storey, (s) => {
    s.openings[id] = fitted;
  });
}

export function removeOpening(storey: Storey, id: OpeningId): Storey {
  return produce(storey, (s) => {
    delete s.openings[id];
  });
}

export function setRoof(storey: Storey, roof: Roof | null): Storey {
  return { ...storey, roof };
}

/** Thermal data of an opening: catalogue window and/or manual U-value (undefined clears). */
export function setOpeningThermal(
  storey: Storey,
  id: OpeningId,
  thermal: { readonly windowId?: string | undefined; readonly U_W_m2K?: number | undefined },
): Storey {
  return produce(storey, (s) => {
    const o = s.openings[id];
    if (!o) return;
    if ('windowId' in thermal) {
      if (thermal.windowId === undefined) delete o.windowId;
      else o.windowId = thermal.windowId;
    }
    if ('U_W_m2K' in thermal) {
      if (thermal.U_W_m2K === undefined || thermal.U_W_m2K <= 0) delete o.U_W_m2K;
      else o.U_W_m2K = thermal.U_W_m2K;
    }
  });
}

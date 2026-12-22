import { roomEnvelopes, type RoomEnvelope, type Surface } from '@hf/geometry';
import type { Catalogue } from '@hf/materials-db';
import type { Project, RoomEmitter, RoomUse, Storey } from '@hf/model';
import { DESIGN_INDOOR_TEMP_C, type RoomHeatLoadInput, type RoomSurface } from '@hf/physics';
import { missingU, type MissingU } from './missing';
import { surfaceProperties } from './surfaceU';

/** A room as the heat load sees it, with its display data. */
export interface RoomInfo {
  readonly id: string;
  readonly storeyId: Storey['id'];
  readonly roomKey: string;
  readonly name: string | undefined;
  readonly use: RoomUse;
  readonly theta_int_C: number;
  readonly floorArea_m2: number;
  readonly emitters: readonly RoomEmitter[];
}

export const roomId = (storeyId: string, roomKey: string): string => `${storeyId}:${roomKey}`;

/** Display data, design temperature and emitters of a room. */
export function roomInfo(storey: Storey, env: RoomEnvelope): RoomInfo {
  const meta = env.metaId === undefined ? undefined : storey.rooms[env.metaId];
  const use: RoomUse = meta?.use ?? 'other';
  return {
    id: roomId(env.storeyId, env.roomKey),
    storeyId: env.storeyId,
    roomKey: env.roomKey,
    name: meta?.name,
    use,
    theta_int_C: meta?.targetTemp_C ?? DESIGN_INDOOR_TEMP_C[use],
    floorArea_m2: env.netFloorArea_m2,
    emitters: meta?.emitters ?? [],
  };
}

function roomSurface(s: Surface, U: number, temps: ReadonlyMap<string, number>): RoomSurface {
  const o = s.other;
  if (o.type !== 'room') return { area_m2: s.area_m2, U_W_m2K: U, boundary: o.type };
  const adjacentTemp_C = temps.get(roomId(o.storeyId, o.roomKey));
  return adjacentTemp_C === undefined
    ? { area_m2: s.area_m2, U_W_m2K: U, boundary: 'unheated' }
    : { area_m2: s.area_m2, U_W_m2K: U, boundary: 'adjacentRoom', adjacentTemp_C };
}

export interface RoomLoadInputs {
  readonly rooms: readonly RoomInfo[];
  readonly inputs: readonly RoomHeatLoadInput[];
  readonly missing: readonly MissingU[];
}

/** Heat load inputs for every room: clear surfaces with U-values and neighbour temperatures. */
export function roomLoadInputs(project: Project, cat: Catalogue): RoomLoadInputs {
  const props = surfaceProperties(project, cat);
  const storeyOf = new Map(project.storeys.map((s) => [s.id, s]));
  const envs = roomEnvelopes(project.storeys).flatMap((env) => {
    const storey = storeyOf.get(env.storeyId);
    return storey ? [{ env, storey, info: roomInfo(storey, env) }] : [];
  });
  const temps = new Map(envs.map((r) => [r.info.id, r.info.theta_int_C]));
  const missing: MissingU[] = [];
  const inputs = envs.map(({ env, storey, info }) => {
    const surfaces = env.surfaces.flatMap((s) => {
      const U = props.U(storey, s);
      if (U === undefined && s.other.type !== 'room') missing.push(missingU(s));
      return U === undefined ? [] : [roomSurface(s, U, temps)];
    });
    return {
      id: info.id,
      theta_int_C: info.theta_int_C,
      volume_m3: env.volume_m3,
      floorArea_m2: env.netFloorArea_m2,
      surfaces,
    };
  });
  return { rooms: envs.map((r) => r.info), inputs, missing };
}

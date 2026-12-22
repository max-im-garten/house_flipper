import { addChain, type ChainEnd } from './chain';
import { NetworkBuilder, type RcNetwork } from './network';
import type { FarSide, SimModel, SimRoom } from './simModel';
import type { Heater } from './stepper';

/**
 * Volumetric heat capacity of air ρ_a·c_a = 1200 J/(m³K). DIN EN ISO 13790:2008 §9.3.1
 * (heat transfer by ventilation; paragraph to verify). Only the dynamics depend on it.
 */
export const AIR_HEAT_CAPACITY_J_M3K = 1200;
/**
 * Heat capacity of furniture and contents per floor area [J/(m²K)]. DIN EN ISO 52016-1:2018
 * Annex B (default κ_furn = 10 kJ/(m²K); table number to verify). Lumped with the room air.
 */
export const FURNITURE_CAPACITY_J_M2K = 10_000;
/** Proportional band of the room thermostats [K] (typical thermostatic valve, DIN EN 215: 1–2 K). */
export const THERMOSTAT_BAND_K = 1;

/** Boundary temperatures: 0 outdoor air, 1 ground, 2 + i unheated space next to room i. */
export const BOUNDARY_OUTDOOR = 0;
export const BOUNDARY_GROUND = 1;
export const unheatedBoundary = (roomIndex: number): number => 2 + roomIndex;

export interface BuiltNetwork {
  readonly network: RcNetwork;
  /** Air node per room (same order as `model.rooms`). */
  readonly roomNodes: readonly number[];
  /** Chain nodes per element (same order as `model.elements`), inside → outside. */
  readonly elementNodes: readonly (readonly number[])[];
  readonly heaters: readonly Heater[];
  /** Room index of each heater. */
  readonly heaterRooms: readonly number[];
}

function farEnd(
  far: FarSide,
  roomIndex: ReadonlyMap<string, number>,
  roomNodes: number[],
  i: number,
): ChainEnd | undefined {
  switch (far.type) {
    case 'outdoor':
      return { boundary: BOUNDARY_OUTDOOR };
    case 'ground':
      return { boundary: BOUNDARY_GROUND };
    case 'unheated':
      return { boundary: unheatedBoundary(i) };
    case 'room': {
      const j = roomIndex.get(far.roomId);
      const node = j === undefined ? undefined : roomNodes[j];
      return node === undefined ? undefined : { node };
    }
  }
}

const roomCapacity = (r: SimRoom) =>
  AIR_HEAT_CAPACITY_J_M3K * r.volume_m3 + FURNITURE_CAPACITY_J_M2K * r.floorArea_m2;

/** Builds the RC network, the heaters and the node maps from the simulation model. */
export function buildNetwork(model: SimModel): BuiltNetwork {
  const b = new NetworkBuilder();
  const roomIndex = new Map(model.rooms.map((r, i) => [r.id, i]));
  const roomNodes = model.rooms.map((r) => b.addNode(roomCapacity(r), true));
  model.rooms.forEach((r, i) =>
    b.linkBoundary(roomNodes[i] ?? 0, BOUNDARY_OUTDOOR, r.ventilation_W_K),
  );
  const elementNodes = model.elements.map((e) => {
    const i = roomIndex.get(e.roomId);
    const air = i === undefined ? undefined : roomNodes[i];
    const far = i === undefined ? undefined : farEnd(e.far, roomIndex, roomNodes, i);
    if (air === undefined || far === undefined) return [];
    b.linkBoundary(air, BOUNDARY_OUTDOOR, e.thermalBridge_W_K);
    return addChain(b, e.cells, e.area_m2, { node: air }, far, e.Rsi_m2K_W, e.Rse_m2K_W);
  });
  for (const o of model.openings) {
    const i = roomIndex.get(o.roomId);
    const air = i === undefined ? undefined : roomNodes[i];
    const far = i === undefined ? undefined : farEnd(o.far, roomIndex, roomNodes, i);
    if (air === undefined || !far) continue;
    b.linkBoundary(air, BOUNDARY_OUTDOOR, o.thermalBridge_W_K);
    if ('node' in far) b.link(air, far.node, o.U_W_m2K * o.area_m2);
    else b.linkBoundary(air, far.boundary, o.U_W_m2K * o.area_m2);
  }
  const heaterRooms = model.rooms.flatMap((r, i) => (r.heater ? [i] : []));
  const heaters = heaterRooms.map((i) => heater(model, i, roomNodes, elementNodes));
  return { network: b.build(), roomNodes, elementNodes, heaters, heaterRooms };
}

/** Underfloor heat goes into the first slab node of the room's floors, area-weighted. */
function heater(
  model: SimModel,
  i: number,
  roomNodes: readonly number[],
  elementNodes: readonly (readonly number[])[],
): Heater {
  const room = model.rooms[i];
  const air = roomNodes[i] ?? 0;
  const floors = model.elements.flatMap((e, k) => {
    const first = elementNodes[k]?.[0];
    return e.roomId === room?.id && e.kind === 'floor' && first !== undefined
      ? [{ node: first, area: e.area_m2 }]
      : [];
  });
  const floorArea = floors.reduce((s, f) => s + f.area, 0);
  const share = floorArea > 0 ? (room?.heater?.underfloorShare ?? 0) : 0;
  const inject = [
    ...(share < 1 ? [{ node: air, weight: 1 - share }] : []),
    ...floors.map((f) => ({ node: f.node, weight: (share * f.area) / floorArea })),
  ].filter((x) => x.weight > 0);
  return {
    sensor: air,
    inject,
    maxPower_W: room?.heater?.maxPower_W ?? 0,
    band_K: room?.heater?.band_K ?? THERMOSTAT_BAND_K,
  };
}

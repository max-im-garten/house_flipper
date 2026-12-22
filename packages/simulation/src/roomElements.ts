import type { RoomEnvelope, Surface } from '@hf/geometry';
import { ELEMENT_PHYSICS, elementKey, roomId, surfaceProperties } from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import {
  elementKindOf,
  resolveConstruction,
  type ConstructionTarget,
  type Project,
  type Storey,
} from '@hf/model';
import {
  DEFAULT_B_U,
  DEFAULT_FRAME_FRACTION,
  DEFAULT_SHADING_FACTOR,
  externalSurfaceResistance,
  F_W,
  G_W,
  R_SI_M2K_W,
  THERMAL_BRIDGE_SURCHARGE_W_M2K,
} from '@hf/physics';
import { elementCells, type AssumedMass } from './layerCells';
import type { FarSide, SimElement, SimOpening } from './simModel';

function far(s: Surface): FarSide {
  const o = s.other;
  if (o.type === 'room') return { type: 'room', roomId: roomId(o.storeyId, o.roomKey) };
  if (o.type === 'unheated') return { type: 'unheated', b_u: DEFAULT_B_U };
  return { type: o.type };
}

function target(storey: Storey, s: Surface): ConstructionTarget | undefined {
  const e = s.element;
  if (e.type === 'opening') return undefined;
  if (e.type === 'wall') {
    const wall = storey.walls[e.wallId];
    return wall && { type: 'wall', wall };
  }
  return { type: e.type, storey };
}

/**
 * Key that identifies an element shared by two rooms, so it is added once. Slabs between
 * storeys come from the upper room's floor; the lower room's ceiling towards a room is skipped.
 */
function sharedKey(s: Surface, ownId: string): string | undefined | 'skip' {
  if (s.other.type !== 'room') return undefined;
  if (s.kind === 'ceiling') return 'skip';
  const other = roomId(s.other.storeyId, s.other.roomKey);
  const pair = [ownId, other].sort().join('|');
  return `${elementKey(s.storeyId, s.element)}|${pair}`;
}

export interface RoomElements {
  readonly elements: SimElement[];
  readonly openings: SimOpening[];
}

/**
 * Elements and openings around the rooms, with the stage-4 U-values (surfaces without a
 * U-value are left out, as in stage 4) and layer cells from the constructions.
 */
export function roomElements(
  project: Project,
  cat: Catalogue,
  envs: readonly { readonly env: RoomEnvelope; readonly storey: Storey }[],
  assumed: AssumedMass,
): RoomElements {
  const props = surfaceProperties(project, cat);
  const dU = THERMAL_BRIDGE_SURCHARGE_W_M2K[project.energy.thermalBridge];
  const seen = new Set<string>();
  const out: RoomElements = { elements: [], openings: [] };
  for (const { env, storey } of envs) {
    const id = roomId(env.storeyId, env.roomKey);
    for (const s of env.surfaces) {
      const key = sharedKey(s, id);
      if (key === 'skip' || (key !== undefined && seen.has(key))) continue;
      if (key !== undefined) seen.add(key);
      const U = props.U(storey, s);
      if (U === undefined) continue;
      const bridge_W_K = s.other.type === 'outdoor' ? dU * s.area_m2 : 0;
      const t = target(storey, s);
      if (!t) {
        out.openings.push(opening(s, id, U, bridge_W_K, props.g(storey, s)));
        continue;
      }
      out.elements.push(element(project, cat, storey, s, t, id, U, bridge_W_K, assumed));
    }
  }
  return out;
}

function opening(
  s: Surface,
  id: string,
  U: number,
  bridge_W_K: number,
  g: number | undefined,
): SimOpening {
  const base = {
    roomId: id,
    far: far(s),
    area_m2: s.area_m2,
    U_W_m2K: U,
    thermalBridge_W_K: bridge_W_K,
  };
  if (g === undefined || s.other.type !== 'outdoor') return base;
  // Q_S = I · F_F·F_S·F_W·g⊥·A, DIN V 4108-6:2003 Eq. (D.8), defaults as in stage 4.
  const aperture_m2 = (1 - DEFAULT_FRAME_FRACTION) * DEFAULT_SHADING_FACTOR * F_W * g * s.area_m2;
  return {
    ...base,
    solar: { aperture_m2, azimuth_deg: s.azimuth_deg ?? 180, tilt_deg: s.tilt_deg },
  };
}

function element(
  project: Project,
  cat: Catalogue,
  storey: Storey,
  s: Surface,
  t: ConstructionTarget,
  id: string,
  U: number,
  bridge_W_K: number,
  assumed: AssumedMass,
): SimElement {
  const kind = resolveConstruction(project, t)?.kind ?? elementKindOf(project, t);
  const physics = ELEMENT_PHYSICS[kind];
  const Rsi = R_SI_M2K_W[physics.direction];
  const Rse = externalSurfaceResistance(physics.exterior, physics.direction);
  const layers = resolveConstruction(project, t)?.layers ?? [];
  // Ground: G_w (groundwater) as in DIN EN 12831-1 §6.3.3; f_g1 (annual swing) is left out,
  // the simulation runs through the year instead.
  const U_eff = s.other.type === 'ground' ? U * G_W : U;
  const R_layers = Math.max(1 / U_eff - Rsi - Rse, 0);
  return {
    key: elementKey(s.storeyId, s.element),
    kind: s.kind,
    roomId: id,
    far: far(s),
    area_m2: s.area_m2,
    cells: elementCells(layers, cat, R_layers, assumed),
    Rsi_m2K_W: Rsi,
    Rse_m2K_W: Rse,
    thermalBridge_W_K: bridge_W_K,
  };
}

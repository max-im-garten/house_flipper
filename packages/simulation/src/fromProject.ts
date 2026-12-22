import { roomEnvelopes } from '@hf/geometry';
import { analyseBuilding, defaultN50_per_h, roomInfo, type RoomInfo } from '@hf/energy';
import { roomEmitterOutput_W, type EmitterConditions } from '@hf/heating';
import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import {
  AIR_HEAT_CAPACITY_Wh_m3K,
  DEFAULT_AIR_CHANGE_PER_H,
  DEFAULT_INTERNAL_GAINS_W_m2,
  designAirFlow_m3_h,
} from '@hf/physics';
import type { AssumedMass } from './layerCells';
import { roomElements } from './roomElements';
import type { SimHeater, SimModel, SimRoom } from './simModel';

/**
 * Air change for the simulation:
 * - 'annual': the monthly-balance rate n = 0.7 / 0.6 h⁻¹ (DIN V 4108-6:2003 Tabelle D.3),
 *   reduced by heat recovery, for typical operation through the year;
 * - 'design': the stage-4 design air flow (DIN EN 12831-1), used to check the steady state.
 */
export type VentilationMode = 'annual' | 'design';

/** Fallback size of an ideal heater without any heat load [W/m²] (assumption, generous). */
const IDEAL_FALLBACK_W_M2 = 100;

export interface ProjectSimModel {
  readonly model: SimModel;
  /** Rooms without emitters: they get an ideal heater (sized to their design heat load). */
  readonly idealHeaterRooms: readonly string[];
  /** Materials whose density or heat capacity was assumed. */
  readonly assumedMass: readonly string[];
}

function ventilation_W_K(
  project: Project,
  info: RoomInfo,
  volume_m3: number,
  mode: VentilationMode,
): number {
  const v = project.energy.ventilation;
  const recovery = v.kind === 'balanced' ? (v.heatRecovery ?? 0) : 0;
  if (mode === 'design') {
    const flow = designAirFlow_m3_h(
      {
        id: info.id,
        theta_int_C: info.theta_int_C,
        volume_m3,
        floorArea_m2: info.floorArea_m2,
        surfaces: [],
      },
      {
        theta_e_C: 0,
        theta_me_C: 0,
        n50_per_h: v.n50_per_h ?? defaultN50_per_h(project.energy.constructionYear),
        ventilationKind: v.kind,
        ...(v.heatRecovery === undefined ? {} : { heatRecovery: v.heatRecovery }),
        thermalBridgeSurcharge_W_m2K: 0,
      },
    );
    return AIR_HEAT_CAPACITY_Wh_m3K * flow;
  }
  const n =
    v.n50_per_h === undefined
      ? DEFAULT_AIR_CHANGE_PER_H.withoutTest
      : DEFAULT_AIR_CHANGE_PER_H.withTest;
  // H_V = 0.34·n·V·(1 − η), DIN V 4108-6:2003 Eq. (D.3), per room with its clear volume.
  return AIR_HEAT_CAPACITY_Wh_m3K * n * volume_m3 * (1 - recovery);
}

function heater(project: Project, info: RoomInfo, designLoad_W: number | undefined): SimHeater {
  const h = project.energy.heating;
  const c: EmitterConditions = {
    flow_C: h.flowTemp_C,
    return_C: h.returnTemp_C,
    room_C: info.theta_int_C,
    roomArea_m2: info.floorArea_m2,
    bathroom: info.use === 'bathroom',
  };
  if (info.emitters.length === 0)
    return {
      maxPower_W: Math.max(designLoad_W ?? IDEAL_FALLBACK_W_M2 * info.floorArea_m2, 0),
      underfloorShare: 0,
      ideal: true,
    };
  const total = roomEmitterOutput_W(info.emitters, c);
  const floor = roomEmitterOutput_W(
    info.emitters.filter((e) => e.kind === 'underfloor'),
    c,
  );
  return { maxPower_W: total, underfloorShare: total > 0 ? floor / total : 0, ideal: false };
}

/** The simulation model of a project: rooms with emitters, elements and openings. */
export function simModelFromProject(
  project: Project,
  cat: Catalogue,
  mode: VentilationMode = 'annual',
): ProjectSimModel {
  const storeyOf = new Map(project.storeys.map((s) => [s.id, s]));
  const envs = roomEnvelopes(project.storeys).flatMap((env) => {
    const storey = storeyOf.get(env.storeyId);
    return storey ? [{ env, storey, info: roomInfo(storey, env) }] : [];
  });
  const loads = new Map(
    analyseBuilding(project, cat).heatLoad?.rooms.map((r) => [r.id, r.phi_HL_W]),
  );
  const assumed: AssumedMass = new Set();
  const rooms: SimRoom[] = envs.map(({ env, info }) => ({
    id: info.id,
    name: info.name,
    use: info.use,
    setpoint_C: info.theta_int_C,
    floorArea_m2: info.floorArea_m2,
    volume_m3: env.volume_m3,
    ventilation_W_K: ventilation_W_K(project, info, env.volume_m3, mode),
    // q_i = 5 W/m² (DIN V 4108-6:2003 Tabelle D.3), constant over the day.
    internalGains_W: DEFAULT_INTERNAL_GAINS_W_m2 * info.floorArea_m2,
    heater: heater(project, info, loads.get(info.id)),
  }));
  const { elements, openings } = roomElements(project, cat, envs, assumed);
  return {
    model: { rooms, elements, openings },
    idealHeaterRooms: rooms.filter((r) => r.heater?.ideal).map((r) => r.id),
    assumedMass: [...assumed].sort(),
  };
}

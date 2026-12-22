import { climateForPostcode } from '@hf/climate';
import type { Catalogue } from '@hf/materials-db';
import { updateHeatingSystem, type Project } from '@hf/model';
import {
  annualScenario,
  coldSnapScenario,
  nodeDepths_m,
  simModelFromProject,
  simulate,
  type SimulationResult,
} from '@hf/simulation';
import {
  COLD_SNAP_DAYS,
  FALLBACK_DESIGN_TEMP_C,
  NIGHT_OFF,
  type ScenarioSpec,
} from './scenarioSpec';

/** One room of a run, with display data. */
export interface SimRoomView {
  readonly id: string;
  readonly name: string | undefined;
  readonly use: string;
  readonly setpoint_C: number;
  readonly ideal: boolean;
  readonly maxPower_W: number;
}

/** One element of a run, for the cross-section over time. */
export interface SimElementView {
  readonly key: string;
  readonly kind: string;
  readonly roomId: string;
  /** What is on the far side: outdoor, ground, unheated, or the id of the neighbouring room. */
  readonly far: string;
  readonly area_m2: number;
  readonly depths_m: readonly number[];
  readonly thickness_m: number;
}

/** Everything the UI shows of a run (plain data: crosses the worker boundary). */
export interface SimulationView {
  readonly spec: ScenarioSpec;
  readonly rooms: readonly SimRoomView[];
  readonly elements: readonly SimElementView[];
  readonly result: SimulationResult;
  readonly assumedMass: readonly string[];
  readonly designOutdoor_C: number | undefined;
  /** Ground temperature of the run [°C]. */
  readonly ground_C: number;
}

/** Builds and runs the chosen scenario for a project (pure; runs in the worker and in tests). */
export function runScenario(project: Project, cat: Catalogue, spec: ScenarioSpec): SimulationView {
  const p = updateHeatingSystem(project, {
    flowTemp_C: spec.flowTemp_C,
    returnTemp_C: spec.returnTemp_C,
  });
  const site = climateForPostcode(p.energy.postcode);
  const { model, assumedMass } = simModelFromProject(p, cat);
  const setback = spec.nightOff ? NIGHT_OFF : undefined;
  const ground_C = site.annualMeanTemp_C ?? 9;
  const design_C = p.energy.designOutdoorTemp_C ?? site.designOutdoorTemp_C;
  const scenario =
    spec.kind === 'year'
      ? annualScenario(site.region, setback)
      : coldSnapScenario(design_C ?? FALLBACK_DESIGN_TEMP_C, ground_C, COLD_SNAP_DAYS, setback);
  const result = simulate(model, scenario, { recordElements: model.elements.map((_, i) => i) });
  return {
    spec,
    rooms: model.rooms.map((r) => ({
      id: r.id,
      name: r.name,
      use: r.use,
      setpoint_C: r.setpoint_C,
      ideal: r.heater?.ideal ?? false,
      maxPower_W: r.heater?.maxPower_W ?? 0,
    })),
    elements: model.elements.map((e) => ({
      key: e.key,
      kind: e.kind,
      roomId: e.roomId,
      far: e.far.type === 'room' ? e.far.roomId : e.far.type,
      area_m2: e.area_m2,
      depths_m: nodeDepths_m(e.cells),
      thickness_m: e.cells.reduce((s, c) => s + c.thickness_m, 0),
    })),
    result,
    assumedMass,
    designOutdoor_C: design_C,
    ground_C,
  };
}

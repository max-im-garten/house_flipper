import type { Material } from '@hf/materials-db';
import type { Project } from '@hf/model';
import type { SimulationView } from './runScenario';
import type { ScenarioSpec } from './scenarioSpec';

export interface SimulationRequest {
  readonly id: number;
  readonly project: Project;
  readonly userMaterials: readonly Material[];
  readonly spec: ScenarioSpec;
}

export type SimulationResponse =
  | { readonly id: number; readonly ok: true; readonly view: SimulationView }
  | { readonly id: number; readonly ok: false; readonly error: string };

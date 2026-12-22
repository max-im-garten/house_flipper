import type { Project } from '@hf/model';
import { create } from 'zustand';
import { useCatalogueStore } from '../constructions/catalogueStore';
import { selectProject, useProjectStore } from '../state/projectStore';
import type { SimulationView } from './runScenario';
import type { ScenarioSpec } from './scenarioSpec';
import type { SimulationRequest, SimulationResponse } from './simulationProtocol';

interface SimulationState {
  /** Scenario choices; flow/return undefined = the project's heating settings. */
  readonly kind: ScenarioSpec['kind'];
  readonly nightOff: boolean;
  readonly flowTemp_C: number | undefined;
  readonly returnTemp_C: number | undefined;
  readonly running: boolean;
  readonly view: SimulationView | undefined;
  /** The project the shown result was computed from (to tell when it is out of date). */
  readonly computedFrom: Project | undefined;
  readonly error: string | undefined;
  /** Hour shown by the time slider (0 … hours − 1). */
  readonly hour: number;
  /** Room highlighted in the chart. */
  readonly roomId: string | undefined;
  /** Element shown in the cross-section (index into `view.elements`). */
  readonly elementIndex: number | undefined;
  readonly set: (
    patch: Partial<
      Pick<
        SimulationState,
        'kind' | 'nightOff' | 'flowTemp_C' | 'returnTemp_C' | 'hour' | 'roomId' | 'elementIndex'
      >
    >,
  ) => void;
  readonly run: () => void;
}

let worker: Worker | undefined;
let lastId = 0;

function getWorker(onMessage: (r: SimulationResponse) => void): Worker {
  if (!worker) {
    worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<SimulationResponse>) => onMessage(e.data);
  }
  return worker;
}

/** Session state of the Simulation tab; runs go to a Web Worker ("Berechne…" meanwhile). */
export const useSimulationStore = create<SimulationState>()((set, get) => ({
  kind: 'coldSnap',
  nightOff: false,
  flowTemp_C: undefined,
  returnTemp_C: undefined,
  running: false,
  view: undefined,
  computedFrom: undefined,
  error: undefined,
  hour: 0,
  roomId: undefined,
  elementIndex: undefined,
  set: (patch) => set(patch),
  run: () => {
    const project = selectProject(useProjectStore.getState());
    const s = get();
    const spec: ScenarioSpec = {
      kind: s.kind,
      nightOff: s.nightOff,
      flowTemp_C: s.flowTemp_C ?? project.energy.heating.flowTemp_C,
      returnTemp_C: s.returnTemp_C ?? project.energy.heating.returnTemp_C,
    };
    const request: SimulationRequest = {
      id: ++lastId,
      project,
      userMaterials: useCatalogueStore.getState().userMaterials,
      spec,
    };
    set({ running: true, error: undefined });
    getWorker((r) => {
      if (r.id !== lastId) return; // an older run finished after a newer one started
      if (!r.ok) return set({ running: false, error: r.error });
      const hours = r.view.result.hours;
      const roomId = get().roomId;
      set({
        running: false,
        view: r.view,
        computedFrom: project,
        hour: Math.min(get().hour, hours - 1),
        roomId: r.view.rooms.some((x) => x.id === roomId) ? roomId : r.view.rooms[0]?.id,
        elementIndex: undefined,
      });
    }).postMessage(request);
  },
}));

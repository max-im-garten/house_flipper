import { extendCatalogue, seedCatalogue } from '@hf/materials-db';
import { runScenario } from './runScenario';
import type { SimulationRequest, SimulationResponse } from './simulationProtocol';

/** The worker scope (the app compiles with the DOM lib, whose `self` is a Window). */
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<SimulationRequest>) => void) | null;
  postMessage: (message: SimulationResponse) => void;
};

/** Runs simulations off the main thread so the UI stays smooth. */
const seed = seedCatalogue();

scope.onmessage = (event) => {
  const { id, project, userMaterials, spec } = event.data;
  let response: SimulationResponse;
  try {
    const view = runScenario(project, extendCatalogue(seed, userMaterials), spec);
    response = { id, ok: true, view };
  } catch (e) {
    response = { id, ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  scope.postMessage(response);
};

import { syncWallLayout } from '@hf/geometry';
import {
  addConstruction,
  addOpening,
  addRoomMeta,
  createProject,
  rect,
  setDefaultConstruction,
  setOpeningThermal,
  storeyWithLoop,
  updateEnergySettings,
  updateStorey,
  type ElementKind,
  type Layer,
  type Project,
} from '@hf/model';
import type { AdvisorLimits } from './recommendationTypes';

/** Test limits in the shape of the seed data (GEG 2024 Anlage 7 / BEG TMA values). */
export const LIMITS: AdvisorLimits = {
  geg: { exteriorWall: 0.24, roof: 0.24, topCeiling: 0.24, floor: 0.3, windows: 1.3 },
  target: { exteriorWall: 0.2, roof: 0.14, topCeiling: 0.14, floor: 0.25, windows: 0.95 },
};

const LAYERS: Partial<Record<ElementKind, Layer[]>> = {
  exteriorWall: [
    { materialId: 'plaster-lime-1800', thickness_m: 0.015 },
    { materialId: 'brick-hlz-w-700', thickness_m: 0.3 },
    { materialId: 'plaster-lime-1800', thickness_m: 0.02 },
  ],
  groundFloor: [
    { materialId: 'screed-cement-2000', thickness_m: 0.05 },
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.16 },
  ],
  topCeiling: [
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.16 },
    { materialId: 'glass-wool-035', thickness_m: 0.04 },
  ],
};

/** Unrenovated bungalow 10 × 8 m on a slab on ground: every rule should fire except the basement one. */
export function oldBungalow(): Project {
  let p = createProject('Test', 'EG');
  for (const [kind, layers] of Object.entries(LAYERS) as [ElementKind, Layer[]][]) {
    const added = addConstruction(p, { name: kind, kind, layers });
    p = setDefaultConstruction(added.project, kind, added.id);
  }
  const ground = p.storeys[0];
  if (!ground) throw new Error('no storey');
  let storey = { ...storeyWithLoop(rect(10, 8)), id: ground.id };
  const south = Object.values(storey.walls).find(
    (w) => storey.corners[w.startId]?.y === 0 && storey.corners[w.endId]?.y === 0,
  );
  if (south) {
    const added = addOpening(storey, south.id, 'window', 5);
    if (added.id) storey = setOpeningThermal(added.storey, added.id, { U_W_m2K: 2.7 });
  }
  storey = addRoomMeta(storey, { x: 5, y: 4 }, 'Wohnen', 'living').storey;
  p = updateStorey(p, ground.id, () => storey);
  // As the app's store does on every commit: wall thickness and sides follow the constructions.
  return syncWallLayout(updateEnergySettings(p, { postcode: '14467' }));
}

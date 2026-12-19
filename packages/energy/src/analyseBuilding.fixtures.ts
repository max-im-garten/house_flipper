import {
  addConstruction,
  addOpening,
  addRoomMeta,
  addStoreyOnTop,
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

const WINDOW_ID = 'generic-pvc-double-lowe-2002';

const LAYERS: Partial<Record<ElementKind, Layer[]>> = {
  exteriorWall: [
    { materialId: 'plaster-gypsum-1200', thickness_m: 0.015 },
    { materialId: 'brick-hlz-w-700', thickness_m: 0.335 },
    { materialId: 'plaster-light-1000', thickness_m: 0.015 },
  ],
  groundFloor: [
    { materialId: 'screed-cement-2000', thickness_m: 0.05 },
    { materialId: 'eps-040', thickness_m: 0.06 },
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.16 },
  ],
  topCeiling: [
    { materialId: 'concrete-reinforced-2300', thickness_m: 0.18 },
    { materialId: 'glass-wool-035', thickness_m: 0.14 },
  ],
};

/** Bungalow 10 × 8 m, one room, one south window, gas condensing boiler. */
export function bungalow(postcode = ''): Project {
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
    if (added.id) storey = setOpeningThermal(added.storey, added.id, { windowId: WINDOW_ID });
  }
  storey = addRoomMeta(storey, { x: 5, y: 4 }, 'Wohnen', 'living').storey;
  p = updateStorey(p, ground.id, () => storey);
  return updateEnergySettings(p, { postcode });
}

/** The bungalow plus a second storey of the same footprint (intermediate floor, no windows). */
export function twoStorey(): Project {
  const base = bungalow();
  const added = addStoreyOnTop(base, 'OG');
  const ground = base.storeys[0];
  const loop = ground && storeyWithLoop(rect(10, 8));
  return loop
    ? updateStorey(added.project, added.storeyId, (s) => ({
        ...loop,
        id: s.id,
        elevation_m: s.elevation_m,
        height_m: s.height_m,
        name: s.name,
      }))
    : added.project;
}

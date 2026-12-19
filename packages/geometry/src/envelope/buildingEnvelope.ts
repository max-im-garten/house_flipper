import type { Storey } from '@hf/model';
import { buildingFootprints } from '../mesh/buildingFootprints';
import { area_m2 } from '../polygon';
import { averageHeight_m } from './averageHeight';
import type { BuildingEnvelope, Surface } from './envelopeTypes';
import { openingSurfaces, totalArea_m2 } from './openingSurfaces';
import { slopedArea_m2, storeyHeights } from './storeyHeights';
import { azimuth_deg, verticalFaceArea_m2 } from './verticalFace';
import { wallSides } from './wallSides';

const OUTDOOR = { type: 'outdoor' } as const;

function outerWalls(storey: Storey): Surface[] {
  const h = storeyHeights(storey);
  return wallSides(storey).outer.flatMap((face) => {
    const [a, b] = face.outer;
    const azimuth = azimuth_deg(face.outwardNormal);
    const openings = openingSurfaces(storey, face.wallId, azimuth, OUTDOOR);
    const gross = verticalFaceArea_m2(a, b, h.gross, h.breaks(a, b));
    const wall: Surface = {
      kind: 'wall',
      storeyId: storey.id,
      element: { type: 'wall', wallId: face.wallId },
      area_m2: Math.max(0, gross - totalArea_m2(openings)),
      tilt_deg: 90,
      azimuth_deg: azimuth,
      other: OUTDOOR,
    };
    return [wall, ...openings];
  });
}

function horizontal(storey: Storey, isBottom: boolean, isTop: boolean, planArea: number) {
  const h = storeyHeights(storey);
  const out: Surface[] = [];
  const base = { storeyId: storey.id, tilt_deg: 0 };
  if (isBottom) {
    out.push({
      ...base,
      kind: 'floor',
      element: { type: 'floor' },
      area_m2: planArea,
      other: { type: 'ground' },
    });
  }
  if (h.roofPitch_deg !== undefined) {
    const area = slopedArea_m2(planArea, h.roofPitch_deg);
    out.push({
      ...base,
      kind: 'roof',
      element: { type: 'roof' },
      area_m2: area,
      tilt_deg: h.roofPitch_deg,
      other: OUTDOOR,
    });
  } else if (isTop) {
    out.push({
      ...base,
      kind: 'ceiling',
      element: { type: 'ceiling' },
      area_m2: planArea,
      other: { type: 'unheated' },
    });
  }
  return out;
}

/**
 * The building envelope in external dimensions (GEG): outer wall faces up to the next floor or
 * the roof underside, windows and doors, the ground floor, the roof (plan area / cos pitch) or the
 * top ceiling to an unheated attic, and the heated volume V_e.
 * Limitation: a storey that sticks out beyond the one above gets no exposed ceiling there.
 */
export function buildingEnvelope(storeys: readonly Storey[]): BuildingEnvelope {
  const surfaces: Surface[] = [];
  let volume = 0;
  storeys.forEach((storey, i) => {
    const footprints = buildingFootprints(storey);
    const planArea = footprints.reduce((s, f) => s + area_m2(f), 0);
    surfaces.push(...outerWalls(storey));
    surfaces.push(...horizontal(storey, i === 0, i === storeys.length - 1, planArea));
    const h = storeyHeights(storey);
    volume += footprints.reduce((s, f) => s + area_m2(f) * averageHeight_m(f, h.gross), 0);
  });
  return { surfaces, heatedVolume_m3: volume };
}

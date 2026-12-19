import { seedCatalogue } from '@hf/materials-db';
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
  updateHeatingSystem,
  updateStorey,
  type ElementKind,
  type Layer,
  type Project,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { analyseBuilding } from './analyseBuilding';

const cat = seedCatalogue();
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
function bungalow(postcode = ''): Project {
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

describe('analyseBuilding', () => {
  it('finds a U-value for every envelope surface and a plausible demand', () => {
    const a = analyseBuilding(bungalow(), cat);
    expect(a.missing).toEqual([]);
    // V_e = 10.365 · 8.365 · 2.75 m³, A_N = 0.32 · V_e
    expect(a.heatedVolume_m3).toBeCloseTo(10.365 * 8.365 * 2.75, 1);
    expect(a.netFloorArea_m2).toBeCloseTo(0.32 * a.heatedVolume_m3, 6);
    const perM2 = a.reference.heat.Q_h_kWh_a / a.netFloorArea_m2;
    // Brick wall U ≈ 0.6, a single storey with ground floor and top ceiling: an old-house range.
    expect(perM2).toBeGreaterThan(60);
    expect(perM2).toBeLessThan(400);
    expect(a.reference.heat.H_T_prime_W_m2K).toBeGreaterThan(0.3);
  });

  it('needs a postcode (or design temperature) for the heat load', () => {
    expect(analyseBuilding(bungalow(), cat).heatLoad).toBeUndefined();
    const a = analyseBuilding(bungalow('14467'), cat);
    expect(a.heatLoad?.rooms).toHaveLength(1);
    expect(a.heatLoad?.rooms[0]?.name).toBe('Wohnen');
    expect(a.heatLoad?.rooms[0]?.theta_int_C).toBe(20);
    expect(a.heatLoad?.total_W).toBeCloseTo(a.heatLoad?.rooms[0]?.phi_HL_W ?? 0, 6);
    // Roughly 40–150 W/m² for an existing bungalow.
    const perM2 = (a.heatLoad?.total_W ?? 0) / (a.heatLoad?.rooms[0]?.floorArea_m2 ?? 1);
    expect(perM2).toBeGreaterThan(40);
    expect(perM2).toBeLessThan(150);
  });

  it('uses the design temperature override without a postcode', () => {
    const p = updateEnergySettings(bungalow(), { designOutdoorTemp_C: -14 });
    expect(analyseBuilding(p, cat).heatLoad?.designOutdoorTemp_C).toBe(-14);
  });

  it('a heat pump needs less final but electric energy than a gas boiler', () => {
    const gas = analyseBuilding(bungalow(), cat).reference.system;
    const hp = analyseBuilding(
      updateHeatingSystem(bungalow(), {
        generator: { kind: 'heatPumpAir' },
        flowTemp_C: 45,
        returnTemp_C: 38,
      }),
      cat,
    ).reference.system;
    expect(hp.finalEnergyTotal_kWh).toBeLessThan(gas.finalEnergyTotal_kWh / 2);
    expect(hp.finalEnergy.every((c) => c.carrier === 'electricity')).toBe(true);
    expect(hp.co2_kg).toBeLessThan(gas.co2_kg);
  });

  it('reports envelope parts without U-value instead of guessing', () => {
    const p = { ...bungalow(), defaultConstructions: {} };
    const kinds = new Set(analyseBuilding(p, cat).missing.map((m) => m.kind));
    expect(kinds).toEqual(new Set(['wall', 'floor', 'ceiling']));
  });
});

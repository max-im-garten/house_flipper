import { seedCatalogue } from '@hf/materials-db';
import type { Construction, ConstructionId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { computeConstruction } from './constructionResult';
import { toThermalLayers } from './thermalLayers';

const cat = seedCatalogue();
const wall = (layers: Construction['layers']): Construction => ({
  id: 'c' as ConstructionId,
  name: 'AW',
  kind: 'exteriorWall',
  layers,
});

describe('construction → physics', () => {
  it('computes U and Glaser for an ETICS wall from catalogue materials', () => {
    const r = computeConstruction(
      wall([
        { materialId: 'plaster-lime-1800', thickness_m: 0.015 },
        { materialId: 'brick-solid-1400', thickness_m: 0.24 },
        { materialId: 'eps-035', thickness_m: 0.14 },
        { materialId: 'plaster-synthetic-resin', thickness_m: 0.01 },
      ]),
      cat,
    );
    // Same layers as the physics hand calculation: U = 0.2221
    expect(r.u?.U_W_m2K).toBeCloseTo(0.2221, 3);
    expect(r.UWithBridges_W_m2K).toBeCloseTo(0.3221, 3);
    expect(r.glaser?.verdict).toBe('noCondensation');
  });

  it('maps μ to the larger value, foils to sd, air layers and inhomogeneous parts', () => {
    const { layers, problems } = toThermalLayers(
      [
        { materialId: 'brick-clinker-1800', thickness_m: 0.115 },
        { materialId: 'proclima-db-plus', thickness_m: 0.0002 },
        { materialId: 'air-still', thickness_m: 0.04, ventilation: 'wellVentilated' },
        {
          materialId: 'glass-wool-035',
          thickness_m: 0.16,
          inhomogeneous: { materialId: 'timber-softwood-500', fraction: 0.1 },
        },
      ],
      cat,
    );
    expect(problems).toEqual([]);
    expect(layers[0]?.mu).toBe(100);
    expect(layers[1]?.sd_m).toBe(2.3);
    expect(layers[1]?.capillaryActive).toBe(false);
    expect(layers[2]?.airLayer).toBe('wellVentilated');
    expect(layers[3]?.inhomogeneous).toEqual({ lambda_W_mK: 0.13, fraction: 0.1 });
  });

  it('reports unknown materials instead of computing', () => {
    const r = computeConstruction(wall([{ materialId: 'ghost', thickness_m: 0.1 }]), cat);
    expect(r.u).toBeUndefined();
    expect(r.problems).toEqual(['ghost']);
  });
});

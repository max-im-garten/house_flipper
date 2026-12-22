import { describe, expect, it } from 'vitest';
import { missingFields } from './completeness';
import { seedCatalogue } from './seedCatalogue';

/**
 * Seed rows that still lack values, grouped by the missing fields. Nothing is invented to close
 * these gaps (CLAUDE.md): ρ for insulation and many products is not on the sheets/tables that
 * were retrieved, and foils/membranes are described by sd instead of λ. U-values need only λ
 * (or sd for foils) and Glaser only μ/sd, so these entries are usable there. This list may only
 * shrink. TODO(stage-5): fill ρ and c from data sheets before the transient simulation needs them.
 */
const KNOWN_GAPS: Readonly<Record<string, readonly string[]>> = {
  rho: [
    'plaster-thermal-t1',
    'plaster-thermal-t2',
    'eps-032',
    'eps-035',
    'eps-040',
    'glass-wool-032',
    'glass-wool-035',
    'glass-wool-040',
    'wood-fibre-board-040',
    'wood-wool-board-090',
    'cellulose-blown-039',
    'straw-bale-052',
    'stone-sandstone',
    'stone-limestone',
    'xella-ytong-pv2-035-thermoplus',
    'xella-ytong-pv2-035-thermo',
    'xella-ytong-pv2-040-standard',
    'xella-ytong-pp2-050-klassik',
    'xella-ytong-pv4-055-statik',
    'xella-ytong-aac-45-600-element',
    'xella-hebel-wall-35-400',
    'xella-hebel-wall-35-500',
    'xella-hebel-wall-45-550',
    'xella-silka-ks-10-1-6',
    'xella-silka-ks-15-1-6',
    'xella-silka-ks-15-1-8',
    'xella-silka-ks-20-2-0',
    'wienerberger-poroton-plan-t9-300',
    'wienerberger-poroton-plan-t10-300',
    'isover-integra-zkf-1-032',
    'isocell-cellulose-blown',
    'isobouw-eps-graphit-032-wdv-ir',
    'knauf-ausbauplatte-gkb-125',
    'claytec-lehm-unterputz-stroh-091',
    'claytec-lehmputz-mineral20-110',
    'conluto-lehm-unterputz-091',
    'steico-zell-038',
    'climacell-s-038',
    'thermofloc-037',
  ],
  'rho,c': [
    'xps-032',
    'xps-035',
    'pur-pir-022',
    'pur-pir-025',
    'pur-pir-030',
    'stone-wool-035',
    'stone-wool-040',
    'perlite-board-045',
    'hemp-mat-043',
    'flax-mat-039',
    'sheep-wool-036',
    'rockwool-klemmrock-035',
    'rockwool-sonorock-035',
    'rockwool-fixrock-035',
    'jackodur-kf-300-standard-20-60',
    'jackodur-kf-300-standard-80-180',
    'jackodur-kf-300-standard-200-320',
    'redstone-clima-redboard-pro-059',
    'redstone-clima-redboard-basic-075',
    'calsitherm-klimaplatte-059',
  ],
  'rho,c,mu': [
    'foam-glass-050',
    'austrotherm-xps-top-30-sf-30',
    'austrotherm-xps-top-30-sf-50',
    'austrotherm-xps-top-30-sf-70',
    'austrotherm-xps-top-30-sf-140',
    'austrotherm-xps-top-30-sf-180',
    'bauder-pir-fa',
    'amorim-dk-f-korkplatte-040',
    'isolena-premium-035',
  ],
  c: [
    'fill-cork-granulate',
    'fill-eps-beads',
    'fill-sand-gravel-dry',
    'capatect-hf-capagreen-681-037',
    'fasba-baustrohballen-052',
    'ecococon-straw-panel-065',
    'hiss-reet-platte-055',
  ],
  'lambda,rho,c': [
    'foil-ptfe-0.05',
    'foil-pa-0.05',
    'foil-pp-0.05',
    'proclima-intello-plus',
    'proclima-db-plus',
  ],
  mu: ['xella-multipor-050', 'rigips-rb-125'],
  'rho,mu': ['wienerberger-poroton-block-t9', 'unipor-ws08-coriso'],
  'c,mu': ['isolena-optimal-038'],
};

describe('seed integrity', () => {
  const cat = seedCatalogue();

  it('loads every seed row', () => {
    expect(cat.materials.filter((m) => m.kind === 'generic')).toHaveLength(132);
    expect(cat.materials.filter((m) => m.kind === 'product')).toHaveLength(78);
    expect(cat.windows).toHaveLength(23);
    expect(cat.sources).toHaveLength(107);
  });

  it('gives every material and window at least one source that exists', () => {
    for (const item of [...cat.materials, ...cat.windows]) {
      expect(item.sourceIds.length, item.id).toBeGreaterThan(0);
      for (const s of item.sourceIds) expect(cat.source(s), `${item.id} → ${s}`).toBeDefined();
    }
  });

  it('has λ, ρ, c, μ and a source for every material except the documented gaps', () => {
    const gaps: Record<string, string[]> = {};
    for (const m of cat.materials) {
      const missing = missingFields(m).join(',');
      if (missing !== '') (gaps[missing] ??= []).push(m.id);
    }
    expect(gaps).toEqual(KNOWN_GAPS);
  });

  it('has λ or a fixed sd for every material, so every layer works in a U-value', () => {
    for (const m of cat.materials) {
      expect(m.lambda_W_mK !== undefined || m.sd_m !== undefined, m.id).toBe(true);
    }
  });

  it('marks generic fill-ins with their origin', () => {
    const brick = cat.material('brick-solid-1400');
    expect(brick?.c_J_kgK).toBe(1000);
    expect(brick?.cOrigin).toBe('iso10456-generic');
    expect(cat.material('concrete-2400')?.cOrigin).toBe('seed');
    expect(cat.material('steel-7800')?.mu?.max).toBe(Infinity);
  });
});

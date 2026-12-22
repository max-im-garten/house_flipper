import type { Layer } from '@hf/model';
import type { OpaqueGroup } from './componentGroups';

/**
 * A way to improve an opaque element: one insulation layer, sized by the advisor to reach the
 * target U, plus fixed finishing layers. Layers are listed inside → outside like constructions.
 */
export interface VariantTemplate {
  readonly id: string;
  readonly group: OpaqueGroup;
  /** Ecological variant: renewable or natural materials (wood fibre, hemp, cellulose, clay, …). */
  readonly ecological: boolean;
  /** `outside`: added on the cold side (ETICS, on-rafter, on top of the top ceiling, below the basement ceiling). `inside`: on the room side. */
  readonly position: 'outside' | 'inside';
  readonly insulation: Omit<Layer, 'thickness_m'>;
  /** Finishing layers in their final order: after the insulation (outside) or before it (inside). */
  readonly finish: readonly Layer[];
  readonly step_m: number;
  readonly max_m: number;
  /** Only for these boundaries (e.g. basement-ceiling insulation needs an unheated room below). */
  readonly boundaries?: readonly ('outdoor' | 'ground' | 'unheated')[];
}

/** Timber share of a battened or joisted insulation layer (6 cm battens at 62.5 cm ≈ 0.1). */
const BATTENS = { materialId: 'timber-softwood-500', fraction: 0.1 } as const;
const STEP = 0.02;
/** ClayTec Lehmbauplatte D20 as the inside lining under rafters (instead of gypsum board). */
const CLAY_BOARD = { materialId: 'claytec-lehmbauplatte-d20', thickness_m: 0.02 } as const;

/**
 * The built-in variants. Each group has at least one conventional and one ecological variant
 * (user requirement 2026-12-22). Conventional variants use generic materials as the
 * comparison; ecological variants use real products (data sheets and EPDs in materials-db).
 * Material ids refer to the catalogue; a test checks they exist and have a λ.
 */
export const VARIANT_TEMPLATES: readonly VariantTemplate[] = [
  {
    id: 'wall-etics-eps',
    group: 'exteriorWall',
    ecological: false,
    position: 'outside',
    insulation: { materialId: 'eps-032' },
    finish: [{ materialId: 'plaster-synthetic-resin', thickness_m: 0.005 }],
    step_m: STEP,
    max_m: 0.3,
  },
  {
    id: 'wall-etics-mineral-wool',
    group: 'exteriorWall',
    ecological: false,
    position: 'outside',
    insulation: { materialId: 'stone-wool-035' },
    finish: [{ materialId: 'plaster-lime-1800', thickness_m: 0.01 }],
    step_m: STEP,
    max_m: 0.3,
  },
  {
    id: 'wall-etics-wood-fibre',
    group: 'exteriorWall',
    ecological: true,
    position: 'outside',
    insulation: { materialId: 'gutex-thermowall-040' },
    finish: [{ materialId: 'plaster-lime-1800', thickness_m: 0.01 }],
    step_m: STEP,
    max_m: 0.3,
  },
  {
    id: 'wall-etics-hemp',
    group: 'exteriorWall',
    ecological: true,
    position: 'outside',
    insulation: { materialId: 'capatect-hanffaser-688-045' },
    finish: [{ materialId: 'plaster-lime-1800', thickness_m: 0.01 }],
    step_m: STEP,
    max_m: 0.3,
  },
  {
    id: 'wall-inside-wood-fibre-clay',
    group: 'exteriorWall',
    ecological: true,
    position: 'inside',
    insulation: { materialId: 'steico-therm-038' },
    finish: [{ materialId: 'claytec-lehm-unterputz-stroh-091', thickness_m: 0.015 }],
    step_m: STEP,
    max_m: 0.1,
  },
  {
    id: 'roof-below-rafters-glass-wool',
    group: 'roof',
    ecological: false,
    position: 'inside',
    insulation: { materialId: 'glass-wool-035', inhomogeneous: BATTENS },
    finish: [{ materialId: 'gypsum-board-900', thickness_m: 0.0125 }],
    step_m: STEP,
    max_m: 0.12,
  },
  {
    id: 'roof-on-rafters-wood-fibre',
    group: 'roof',
    ecological: true,
    position: 'outside',
    insulation: { materialId: 'gutex-multitherm-040' },
    finish: [],
    step_m: STEP,
    max_m: 0.24,
  },
  {
    id: 'roof-below-rafters-hemp',
    group: 'roof',
    ecological: true,
    position: 'inside',
    insulation: { materialId: 'thermo-hanf-combi-jute-040', inhomogeneous: BATTENS },
    finish: [CLAY_BOARD],
    step_m: STEP,
    max_m: 0.12,
  },
  {
    id: 'roof-below-rafters-sheep-wool',
    group: 'roof',
    ecological: true,
    position: 'inside',
    insulation: { materialId: 'isolena-optimal-038', inhomogeneous: BATTENS },
    finish: [CLAY_BOARD],
    step_m: STEP,
    max_m: 0.12,
  },
  {
    id: 'ceiling-top-stone-wool',
    group: 'topCeiling',
    ecological: false,
    position: 'outside',
    insulation: { materialId: 'stone-wool-035' },
    finish: [],
    step_m: STEP,
    max_m: 0.36,
  },
  {
    id: 'ceiling-top-cellulose',
    group: 'topCeiling',
    ecological: true,
    position: 'outside',
    insulation: { materialId: 'isocell-cellulose-blown', inhomogeneous: BATTENS },
    finish: [{ materialId: 'osb-650', thickness_m: 0.022 }],
    step_m: STEP,
    max_m: 0.36,
  },
  {
    id: 'floor-basement-eps',
    group: 'floor',
    ecological: false,
    position: 'outside',
    insulation: { materialId: 'eps-035' },
    finish: [],
    step_m: STEP,
    max_m: 0.16,
    boundaries: ['unheated'],
  },
  {
    id: 'floor-basement-cork',
    group: 'floor',
    ecological: true,
    position: 'outside',
    insulation: { materialId: 'amorim-dk-f-korkplatte-040' },
    finish: [],
    step_m: STEP,
    max_m: 0.16,
    boundaries: ['unheated'],
  },
];

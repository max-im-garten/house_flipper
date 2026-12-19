import {
  addConstruction,
  setDefaultConstruction,
  setOpeningThermal,
  type ElementKind,
  type Layer,
  type Project,
  type Storey,
} from '@hf/model';

const L = (materialId: string, thickness_m: number, extra: Partial<Layer> = {}): Layer => ({
  materialId,
  thickness_m,
  ...extra,
});

/**
 * Plausible constructions of a 1990s house, inside → outside, built from catalogue materials.
 * Exterior wall 36.5 cm thermal brick (U ≈ 0.61), roof with 18 cm mineral wool between rafters
 * plus wood-fibre sarking (U ≈ 0.18).
 */
const DEMO_CONSTRUCTIONS: Readonly<Record<ElementKind, readonly Layer[]>> = {
  exteriorWall: [
    L('plaster-gypsum-1200', 0.015),
    L('brick-hlz-w-700', 0.335),
    L('plaster-light-1000', 0.015),
  ],
  interiorWall: [
    L('plaster-gypsum-1200', 0.01),
    L('sandlime-ks-1400', 0.095),
    L('plaster-gypsum-1200', 0.01),
  ],
  roof: [
    L('gypsum-board-900', 0.0125),
    L('proclima-db-plus', 0.0002),
    L('glass-wool-035', 0.18, {
      inhomogeneous: { materialId: 'timber-softwood-500', fraction: 0.12 },
    }),
    L('wood-fibre-board-040', 0.06),
  ],
  groundFloor: [
    L('screed-cement-2000', 0.05),
    L('eps-040', 0.06),
    L('concrete-reinforced-2300', 0.16),
  ],
  intermediateFloor: [
    L('screed-cement-2000', 0.045),
    L('eps-040', 0.03),
    L('concrete-reinforced-2300', 0.18),
    L('plaster-gypsum-1200', 0.01),
  ],
  topCeiling: [L('concrete-reinforced-2300', 0.18), L('glass-wool-035', 0.14)],
};

/** Windows: PVC, double low-e glazing, built from 2002 (existing-building default value). */
export const DEMO_WINDOW_ID = 'generic-pvc-double-lowe-2002';

/** Adds the demo constructions as project defaults. Names come from the element-kind labels. */
export function withDemoConstructions(project: Project, name: (k: ElementKind) => string): Project {
  let p = project;
  for (const [kind, layers] of Object.entries(DEMO_CONSTRUCTIONS) as [ElementKind, Layer[]][]) {
    const added = addConstruction(p, { name: name(kind), kind, layers });
    p = setDefaultConstruction(added.project, kind, added.id);
  }
  return p;
}

/** Assigns the demo window product to every window of a storey. */
export function withDemoWindows(storey: Storey): Storey {
  return Object.values(storey.openings)
    .filter((o) => o.kind === 'window')
    .reduce((s, o) => setOpeningThermal(s, o.id, { windowId: DEMO_WINDOW_ID }), storey);
}

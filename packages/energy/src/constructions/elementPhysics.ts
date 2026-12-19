import type { ElementKind } from '@hf/model';
import type { ExteriorSide, HeatFlowDirection } from '@hf/physics';

export interface ElementPhysics {
  readonly direction: HeatFlowDirection;
  readonly exterior: ExteriorSide;
  readonly isRoof: boolean;
  /** Glaser applies to elements between inside and outdoor air (DIN 4108-3 exempts ground contact). */
  readonly glaser: boolean;
}

/**
 * Boundary conditions per element kind. Heat flows up through roofs and top ceilings and down
 * through floors (heated room above). TODO(stage-4): unheated attics/basements as own zones.
 */
export const ELEMENT_PHYSICS: Readonly<Record<ElementKind, ElementPhysics>> = {
  exteriorWall: { direction: 'horizontal', exterior: 'outdoor', isRoof: false, glaser: true },
  interiorWall: { direction: 'horizontal', exterior: 'interior', isRoof: false, glaser: false },
  roof: { direction: 'upward', exterior: 'outdoor', isRoof: true, glaser: true },
  groundFloor: { direction: 'downward', exterior: 'ground', isRoof: false, glaser: false },
  intermediateFloor: { direction: 'downward', exterior: 'interior', isRoof: false, glaser: false },
  topCeiling: { direction: 'upward', exterior: 'outdoor', isRoof: false, glaser: true },
};

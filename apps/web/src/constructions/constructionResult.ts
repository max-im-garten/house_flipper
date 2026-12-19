import type { Catalogue } from '@hf/materials-db';
import type { Construction } from '@hf/model';
import {
  glaser,
  uValue,
  withThermalBridgeSurcharge,
  type GlaserResult,
  type ThermalBridgeOption,
  type UValueResult,
} from '@hf/physics';
import { ELEMENT_PHYSICS } from './elementPhysics';
import { toThermalLayers } from './thermalLayers';

export interface ConstructionResult {
  readonly u: UValueResult | undefined;
  /** U including the flat-rate thermal bridge surcharge (envelope elements only). */
  readonly UWithBridges_W_m2K: number | undefined;
  readonly glaser: GlaserResult | undefined;
  readonly problems: readonly string[];
}

/** Default surcharge without a detailed thermal bridge proof (DIN V 4108-6 / GEG §24). */
export const DEFAULT_BRIDGE_OPTION: ThermalBridgeOption = 'default';

/** U-value and Glaser result of a construction in its element's boundary conditions. */
export function computeConstruction(c: Construction, cat: Catalogue): ConstructionResult {
  const physics = ELEMENT_PHYSICS[c.kind];
  const { layers, problems } = toThermalLayers(c.layers, cat);
  if (layers.length === 0 || problems.length > 0) {
    return { u: undefined, UWithBridges_W_m2K: undefined, glaser: undefined, problems };
  }
  const u = uValue({ layers, direction: physics.direction, exterior: physics.exterior });
  const envelope = physics.exterior !== 'interior';
  return {
    u,
    UWithBridges_W_m2K: envelope
      ? withThermalBridgeSurcharge(u.U_W_m2K, DEFAULT_BRIDGE_OPTION)
      : undefined,
    glaser: physics.glaser
      ? glaser({ layers, direction: physics.direction, isRoof: physics.isRoof })
      : undefined,
    problems,
  };
}

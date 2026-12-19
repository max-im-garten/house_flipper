import type { Storey, Vec2 } from '@hf/model';
import { DEFAULT_SLAB_THICKNESS_M } from '../mesh/storeyMeshes';
import { storeyRoof } from '../roof/storeyRoof';
import type { HeightAt } from './verticalFace';

/** Height functions of a storey: under a roof they follow the roof underside. */
export interface StoreyHeights {
  /** Gross wall height (floor to floor, or to the roof). */
  readonly gross: HeightAt;
  /** Clear room height (gross minus the slab above, or to the roof). */
  readonly clear: HeightAt;
  readonly breaks: (a: Vec2, b: Vec2) => number[];
  /** Roof pitch in degrees, or undefined without roof. */
  readonly roofPitch_deg: number | undefined;
}

export function storeyHeights(storey: Storey): StoreyHeights {
  const roof = storeyRoof(storey);
  if (roof && storey.roof) {
    const pitch = storey.roof.type === 'flat' ? 0 : storey.roof.pitch_deg;
    return {
      gross: roof.heightAt,
      clear: roof.heightAt,
      breaks: roof.breakParams,
      roofPitch_deg: pitch,
    };
  }
  return {
    gross: () => storey.height_m,
    clear: () => storey.height_m - DEFAULT_SLAB_THICKNESS_M,
    breaks: () => [],
    roofPitch_deg: undefined,
  };
}

/** Sloped roof area above a plan area with a uniform pitch: A / cos(pitch). */
export const slopedArea_m2 = (planArea_m2: number, pitch_deg: number): number =>
  planArea_m2 / Math.cos((pitch_deg * Math.PI) / 180);

import type { Roof } from '@hf/model';
import type { RoofFrame } from './frame';

const tanPitch = (roof: Roof): number =>
  roof.type === 'flat' ? 0 : Math.tan((roof.pitch_deg * Math.PI) / 180);

/** Distances (m) of local point (s, r) from the four wall-face box edges: s0, s1, r0, r1 side. */
export function edgeDistances(frame: RoofFrame, s: number, r: number): number[] {
  return [s - frame.s0_m, frame.s1_m - s, r - frame.r0_m, frame.r1_m - r];
}

/**
 * Roof underside above the storey floor at local (s, r), as an unbounded plane formula:
 * it equals eavesHeight_m on the wall faces and continues downwards over the overhang.
 */
export function undersideHeight(roof: Roof, frame: RoofFrame, s: number, r: number): number {
  const tan = tanPitch(roof);
  const e = roof.eavesHeight_m;
  switch (roof.type) {
    case 'flat':
      return e;
    case 'shed':
      return e + (r - frame.r0_m) * tan;
    case 'gable': {
      const half = (frame.r1_m - frame.r0_m) / 2;
      return e + (half - Math.abs(r - (frame.r0_m + frame.r1_m) / 2)) * tan;
    }
    case 'hip':
      return e + Math.min(...edgeDistances(frame, s, r)) * tan;
  }
}

export function ridgeHeight(roof: Roof, frame: RoofFrame): number {
  const tan = tanPitch(roof);
  const length_m = frame.s1_m - frame.s0_m;
  const width_m = frame.r1_m - frame.r0_m;
  switch (roof.type) {
    case 'flat':
      return roof.eavesHeight_m;
    case 'shed':
      return roof.eavesHeight_m + width_m * tan;
    case 'gable':
      return roof.eavesHeight_m + (width_m / 2) * tan;
    case 'hip':
      return roof.eavesHeight_m + (Math.min(length_m, width_m) / 2) * tan;
  }
}

/** Vertical offset of the roof top surface over the underside for a thickness perpendicular to the plane. */
export function verticalThickness(roof: Roof, thickness_m: number): number {
  return roof.type === 'flat'
    ? thickness_m
    : thickness_m / Math.cos((roof.pitch_deg * Math.PI) / 180);
}

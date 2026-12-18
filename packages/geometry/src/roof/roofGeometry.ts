import type { Roof, Vec2 } from '@hf/model';
import { roofBreakParams } from './breakParams';
import { roofRect } from './facets';
import { buildFrame } from './frame';
import { buildGableInfill } from './gableInfill';
import { ridgeHeight, undersideHeight } from './heights';
import type { MeshData } from './meshData';
import { buildRoofMesh } from './roofMesh';

export interface RoofInput {
  readonly roof: Roof;
  /** Outer outline of the storey's walls (outer wall faces), CCW, metres. May be non-rectangular. */
  readonly footprint: readonly Vec2[];
  /** World z of the storey's finished floor. */
  readonly floorZ: number;
  /** Roof build-up thickness for display (default 0.25 m), measured perpendicular to the roof plane. */
  readonly thickness_m?: number;
  /** Wall thickness of the gable-end infill (default 0.3 m). */
  readonly gableThickness_m?: number;
}

export interface RoofGeometry {
  /** The roof as a closed solid (top surface, underside, edges). */
  readonly mesh: MeshData;
  /** Wall infill from eaves height up to the roof underside (gable and shed roofs), inward of the footprint edges. */
  readonly gableInfill: MeshData;
  /** Height of the roof underside above the storey floor at plan point p; eaves height outside the roof. */
  heightAt(p: Vec2): number;
  /** Parameters t in (0, 1) along plan segment a to b where heightAt has kinks (ridge, hip lines), sorted. */
  breakParams(a: Vec2, b: Vec2): number[];
  /** Ridge height above the storey floor (eaves height for flat). */
  readonly ridgeHeight_m: number;
  /** Plan rectangle the roof covers incl. overhang (4 points, CCW). */
  readonly outline: readonly Vec2[];
}

const DEFAULT_THICKNESS_M = 0.25;
const DEFAULT_GABLE_THICKNESS_M = 0.3;

/**
 * Roof over the oriented bounding box of the footprint. Limitation: L/T-shaped footprints
 * get one roof over their bounding box. Hip roofs run the ridge along the longer box side.
 */
export function roofGeometry(input: RoofInput): RoofGeometry {
  const { roof, footprint, floorZ } = input;
  const frame = buildFrame(footprint, roof.ridgeAngle_deg, roof.type === 'hip');
  const rect = roofRect(roof, frame);
  const tol = 1e-9;
  const heightAt = (p: Vec2): number => {
    const l = frame.toLocal(p);
    const inside =
      l.x >= rect.s0 - tol && l.x <= rect.s1 + tol && l.y >= rect.r0 - tol && l.y <= rect.r1 + tol;
    return inside ? undersideHeight(roof, frame, l.x, l.y) : roof.eavesHeight_m;
  };
  const breakParams = (a: Vec2, b: Vec2): number[] => roofBreakParams(roof, frame, a, b);
  return {
    mesh: buildRoofMesh(roof, frame, floorZ, input.thickness_m ?? DEFAULT_THICKNESS_M),
    gableInfill: buildGableInfill({
      roof,
      footprint,
      floorZ,
      thickness_m: input.gableThickness_m ?? DEFAULT_GABLE_THICKNESS_M,
      heightAt,
      breakParams,
    }),
    heightAt,
    breakParams,
    ridgeHeight_m: ridgeHeight(roof, frame),
    outline: [
      frame.toWorld(rect.s0, rect.r0),
      frame.toWorld(rect.s1, rect.r0),
      frame.toWorld(rect.s1, rect.r1),
      frame.toWorld(rect.s0, rect.r1),
    ],
  };
}

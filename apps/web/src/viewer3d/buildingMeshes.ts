import {
  area_m2,
  buildingFootprints,
  roofGeometry,
  slabMesh,
  storeyMeshes,
  type MeshData,
  type StoreyMeshes,
} from '@hf/geometry';
import type { Storey, Vec2 } from '@hf/model';

export const SLAB_THICKNESS_M = 0.2;

export interface StoreyModel extends StoreyMeshes {
  readonly storey: Storey;
  /** Ceiling slab on top of the storey if nothing (no roof, no storey) is above it. */
  readonly ceiling: MeshData | undefined;
  readonly roof: MeshData | undefined;
}

/** The largest outline of a storey, which the roof is fitted to. */
function mainFootprint(storey: Storey): Vec2[] | undefined {
  return buildingFootprints(storey).sort((a, b) => area_m2(b) - area_m2(a))[0];
}

/**
 * 3D meshes for one storey. With a roof, walls are cut to the roof underside (so gable walls form
 * their triangles); otherwise they have the storey height.
 */
export function storeyModel(storey: Storey, isTop: boolean): StoreyModel {
  const footprint = storey.roof ? mainFootprint(storey) : undefined;
  const roof =
    storey.roof && footprint
      ? roofGeometry({ roof: storey.roof, footprint, floorZ: storey.elevation_m })
      : undefined;
  const meshes = storeyMeshes(storey, {
    slabThickness_m: SLAB_THICKNESS_M,
    ...(roof ? { topHeightAt: roof.heightAt, topBreaks: roof.breakParams } : {}),
  });
  const top = storey.elevation_m + storey.height_m;
  const ceiling =
    isTop && !roof
      ? slabMesh(buildingFootprints(storey), top + SLAB_THICKNESS_M, SLAB_THICKNESS_M)
      : undefined;
  return { ...meshes, storey, ceiling, roof: roof?.mesh };
}

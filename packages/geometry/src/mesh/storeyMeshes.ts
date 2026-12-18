import type { OpeningId, OpeningKind, Storey, WallId } from '@hf/model';
import { buildingFootprints } from './buildingFootprints';
import type { MeshData } from './meshData';
import { openingPaneMesh } from './paneMesh';
import { slabMesh } from './slabMesh';
import { wallFootprints } from './wallFootprints';
import { buildWallMesh, type WallMeshOptions } from './wallMesh';

export const DEFAULT_SLAB_THICKNESS_M = 0.2;

export interface StoreyMeshes {
  readonly walls: { wallId: WallId; mesh: MeshData }[];
  readonly panes: { openingId: OpeningId; kind: OpeningKind; mesh: MeshData }[];
  readonly floorSlab: MeshData;
}

/** All meshes of a storey: walls (with openings), opening panes and the floor slab hanging below the floor. */
export function storeyMeshes(
  storey: Storey,
  opts: WallMeshOptions & { slabThickness_m?: number } = {},
): StoreyMeshes {
  const footprints = wallFootprints(storey);
  return {
    walls: Object.keys(storey.walls).map((key) => {
      const wallId = key as WallId;
      return { wallId, mesh: buildWallMesh(storey, wallId, footprints.get(wallId) ?? [], opts) };
    }),
    panes: Object.values(storey.openings).map((o) => ({
      openingId: o.id,
      kind: o.kind,
      mesh: openingPaneMesh(storey, o.id),
    })),
    floorSlab: slabMesh(
      buildingFootprints(storey),
      storey.elevation_m,
      opts.slabThickness_m ?? DEFAULT_SLAB_THICKNESS_M,
    ),
  };
}

import { wallFootprints } from '@hf/geometry';
import { length, sub, type Storey, type Vec2, type Wall, type WallId } from '@hf/model';
import { useMemo } from 'react';

/**
 * Plan outlines of all walls with mitred joints, shared with the 3D meshes. Memoized per storey
 * object (storeys are immutable).
 */
export function useWallOutlines(storey: Storey): ReadonlyMap<WallId, readonly Vec2[]> {
  return useMemo(() => wallFootprints(storey), [storey]);
}

export function wallLength_m(storey: Storey, wall: Wall): number {
  const a = storey.corners[wall.startId];
  const b = storey.corners[wall.endId];
  return a && b ? length(sub(b, a)) : 0;
}

import type { Storey, Vec2 } from '@hf/model';
import { buildingFootprints } from '../mesh/buildingFootprints';
import { area_m2 } from '../polygon';
import { roofGeometry, type RoofGeometry } from './roofGeometry';

/** The largest outline of a storey, which its roof is fitted to. */
export function mainFootprint(storey: Storey): Vec2[] | undefined {
  return buildingFootprints(storey).sort((a, b) => area_m2(b) - area_m2(a))[0];
}

/** The storey's roof fitted to its main footprint, or undefined without roof or walls. */
export function storeyRoof(storey: Storey): RoofGeometry | undefined {
  const footprint = storey.roof ? mainFootprint(storey) : undefined;
  return storey.roof && footprint
    ? roofGeometry({ roof: storey.roof, footprint, floorZ: storey.elevation_m })
    : undefined;
}

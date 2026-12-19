import { CLIMATE_REGIONS, REFERENCE_CLIMATE } from './regions';
import { designTemperatureRows, postcodeAreas, type DesignTemperatureRow } from './seedData';
import type { SiteClimate } from './types';

const ROWS = new Map(designTemperatureRows().map((r) => [r.city, r]));
const AREAS = postcodeAreas();

/** Source of the design temperatures, for display next to the numbers. */
export const DESIGN_TEMPERATURE_SOURCE =
  'Norm-Außentemperatur and θm,e per town: mepbau climate data derived the DIN/TS 12831-1:2020-04 way from DWD data ' +
  '(mepbau.com/loesungen/heizlast/norm-aussentemperatur, not the norm table), limited to the DIN/TS 12831-1 ' +
  'postcode range of the town published by heiznorm.de (BWP Klimakarte). Postcode to town: nearest listed town ' +
  'per two-digit postcode area (assignment by this package).';

/** Keep the derived value inside the town's published norm range (the norm value of every postcode lies in it). */
function designTemp_C(row: DesignTemperatureRow): number {
  const range = row.thetaERange_C;
  if (!range) return row.thetaEDerived_C;
  return Math.min(Math.max(row.thetaEDerived_C, range[0]), range[1]);
}

const FALLBACK: SiteClimate = {
  region: REFERENCE_CLIMATE,
  designOutdoorTemp_C: undefined,
  annualMeanTemp_C: undefined,
  location: undefined,
  matchedBy: 'fallback',
};

/** Postcode → climate region + design temperature; unknown or malformed postcodes fall back to the reference climate. */
export function climateForPostcode(postcode: string): SiteClimate {
  const plz = postcode.trim();
  if (!/^\d{5}$/.test(plz)) return FALLBACK;
  const row = ROWS.get(AREAS.get(plz.slice(0, 2)) ?? '');
  if (!row) return FALLBACK;
  const region = CLIMATE_REGIONS.find((r) => r.id === `try-${row.tryRegion}`) ?? REFERENCE_CLIMATE;
  return {
    region,
    designOutdoorTemp_C: designTemp_C(row),
    annualMeanTemp_C: row.thetaMe_C,
    location: row.city,
    matchedBy: 'postcode',
  };
}

/** Always 12 values, January to December. */
export type Monthly = readonly number[];

/** Days per month of a non-leap year (DIN V 18599-10 uses 365 days). */
export const DAYS_PER_MONTH: Monthly = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export interface SurfaceIrradiation {
  /** 0 = horizontal, 90 = vertical. */
  readonly tilt_deg: number;
  /** 0 = north, 90 = east, 180 = south, 270 = west (ignored for tilt 0). */
  readonly azimuth_deg: number;
  /** Irradiation sum per month [kWh/m²]. */
  readonly monthly_kWh_m2: Monthly;
}

export interface ClimateRegion {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  /** Monthly mean outdoor air temperature [°C]. */
  readonly theta_e_C: Monthly;
  readonly irradiation: readonly SurfaceIrradiation[];
  /** Where the irradiation table comes from: this region itself or the Potsdam reference climate (gap, see README). */
  readonly irradiationBasis: 'region' | 'reference-climate';
}

export interface SiteClimate {
  readonly region: ClimateRegion;
  /** Norm-Außentemperatur θe for the heat load [°C]. */
  readonly designOutdoorTemp_C: number | undefined;
  /** Annual mean outdoor temperature θm,e [°C] (ground heat loss). */
  readonly annualMeanTemp_C: number | undefined;
  /** The matched town. */
  readonly location: string | undefined;
  readonly matchedBy: 'postcode' | 'fallback';
}

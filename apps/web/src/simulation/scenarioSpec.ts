/** What the user chose in the Simulation tab. */
export interface ScenarioSpec {
  readonly kind: 'coldSnap' | 'year';
  /** "Heizung nachts aus": heating off from 22 to 6 o'clock. */
  readonly nightOff: boolean;
  /** System temperatures for the run (heat-pump check); default: the project's. */
  readonly flowTemp_C: number;
  readonly returnTemp_C: number;
}

export const NIGHT_OFF = { from_h: 22, to_h: 6 } as const;
export const COLD_SNAP_DAYS = 7;
/** Used when neither a postcode nor an override gives a design temperature (assumption). */
export const FALLBACK_DESIGN_TEMP_C = -12;

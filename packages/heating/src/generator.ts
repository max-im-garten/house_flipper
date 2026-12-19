import type { GeneratorKind } from '@hf/model';

/**
 * Generator expenditure factors e_g [-] = fuel input / heat output of the generator (non-heat-pump).
 *
 * Boilers: DIN V 4701-10:2003-08 Tabelle C.3-4b … C.3-4f, row A_N = 100 m², boiler in an unheated
 * room, as reproduced by Schulungsstelle Traunstein (Energieberatung, Anlagenaufwandszahl):
 *   Konstanttemperaturkessel 1.38 | Niedertemperaturkessel 1.15 |
 *   Brennwertkessel 70/55 1.08 | 55/45 1.05 | 35/28 1.00.
 * Simplification: the dependence on A_N and on the boiler location is ignored.
 * Other generators (published ranges, DIN V 4701-10 Kurzbeschreibung delta-q, Tabelle 6):
 *   Fernwärme 1.01 … 1.14 (midpoint 1.08), elektrisch direkt 1.0,
 *   Pelletkessel 1.36 … 1.38 (table method, DEPI Infoblatt; 1.37),
 *   Stückholzkessel: ASSUMPTION 1.74 (midpoint of 1.71 … 1.76 listed for e_H,g,Bio, attribution
 *   to log wood vs. pellets uncertain).
 */
const CONSTANT_TEMPERATURE = 1.38;
const LOW_TEMPERATURE = 1.15;

/** (return temperature [°C], e_g) support points of condensing boilers, DIN V 4701-10 Tab. C.3-4. */
const CONDENSING_POINTS: readonly (readonly [number, number])[] = [
  [28, 1.0],
  [45, 1.05],
  [55, 1.08],
];

/**
 * Boilers installed before this year are treated as constant-temperature boilers.
 * ASSUMPTION: constant-temperature boilers dominate the stock built before ~1990 (low-temperature
 * boilers became standard with the Heizungsanlagen-Verordnung 1989/1998; no table in the norm).
 */
const CONSTANT_TEMPERATURE_BEFORE_YEAR = 1990;

function interpolate(points: readonly (readonly [number, number])[], x: number): number {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return 1;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return last[1];
}

/** Expenditure factor of a combustion / district-heating / direct-electric generator (not heat pumps). */
export function generatorExpenditure(
  kind: GeneratorKind,
  installYear: number | undefined,
  returnTemp_C: number,
): number {
  const old = installYear !== undefined && installYear < CONSTANT_TEMPERATURE_BEFORE_YEAR;
  switch (kind) {
    case 'gasCondensing':
    case 'oilCondensing':
      return interpolate(CONDENSING_POINTS, returnTemp_C);
    case 'gasLowTemperature':
    case 'oilLowTemperature':
      return old ? CONSTANT_TEMPERATURE : LOW_TEMPERATURE;
    case 'pelletBoiler':
      return 1.37;
    case 'logWoodBoiler':
      return 1.74;
    case 'districtHeating':
      return 1.08;
    case 'electricDirect':
      return 1.0;
    case 'heatPumpAir':
    case 'heatPumpBrine':
    case 'heatPumpWater':
      return 1;
  }
}

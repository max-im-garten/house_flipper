export type EfficiencyClass = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

/** Upper bounds (inclusive) of the classes A+ … G, GEG 2024 Anlage 10 (Wohngebäude, Endenergie). */
export const EFFICIENCY_CLASS_UPPER_BOUNDS: readonly (readonly [EfficiencyClass, number])[] = [
  ['A+', 30],
  ['A', 50],
  ['B', 75],
  ['C', 100],
  ['D', 130],
  ['E', 160],
  ['F', 200],
  ['G', 250],
];

/**
 * GEG 2024 Anlage 10: efficiency class of a residential building from its final energy
 * [kWh/(m²·a)] per m² Gebäudenutzfläche. Above 250 kWh/(m²·a) the class is H.
 */
export function efficiencyClass(finalEnergy_kWh_m2a: number): EfficiencyClass {
  for (const [cls, upper] of EFFICIENCY_CLASS_UPPER_BOUNDS) {
    if (finalEnergy_kWh_m2a <= upper) return cls;
  }
  return 'H';
}

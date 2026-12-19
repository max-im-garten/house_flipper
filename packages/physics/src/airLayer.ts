import type { HeatFlowDirection } from './thermalLayer';

/**
 * Thermal resistance of unventilated air layers with high-emissivity surfaces (ε ≥ 0.8)
 * [m²K/W] by thickness [mm]. DIN EN ISO 6946:2018 Table 8; intermediate values by linear
 * interpolation (§6.9.2). Columns: upward, horizontal, downward.
 */
const TABLE_8: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0],
  [5, 0.11, 0.11, 0.11],
  [7, 0.13, 0.13, 0.13],
  [10, 0.15, 0.15, 0.15],
  [15, 0.16, 0.17, 0.17],
  [25, 0.16, 0.18, 0.19],
  [50, 0.16, 0.18, 0.21],
  [100, 0.16, 0.18, 0.22],
  [300, 0.16, 0.18, 0.23],
];

const COLUMN: Readonly<Record<HeatFlowDirection, 1 | 2 | 3>> = {
  upward: 1,
  horizontal: 2,
  downward: 3,
};

/**
 * R of an unventilated air layer. Layers thicker than 300 mm are outside the table's range;
 * the 300 mm value is used (TODO(stage-4): DIN EN ISO 6946 Annex D for thick/low-ε layers).
 */
export function unventilatedAirLayerResistance_m2K_W(
  thickness_m: number,
  direction: HeatFlowDirection,
): number {
  if (thickness_m < 0) throw new RangeError('thickness_m must be ≥ 0');
  const d_mm = thickness_m * 1000;
  const col = COLUMN[direction];
  for (let i = 1; i < TABLE_8.length; i += 1) {
    const lo = TABLE_8[i - 1];
    const hi = TABLE_8[i];
    if (lo && hi && d_mm <= hi[0]) {
      const t = (d_mm - lo[0]) / (hi[0] - lo[0]);
      return lo[col] + t * (hi[col] - lo[col]);
    }
  }
  return TABLE_8[TABLE_8.length - 1]?.[col] ?? 0;
}

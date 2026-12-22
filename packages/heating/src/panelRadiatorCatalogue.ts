import type { PanelRadiatorType } from '@hf/model';

/**
 * Steel panel radiators: output per metre length at 75/65/20 °C (DIN EN 442-2) and exponent n.
 *
 * Source status: NOT VERIFIED. The session that entered these values could not reach any
 * manufacturer data sheet (Kermi therm-x2 Profil-K, Buderus Logatrend VK-Profil, Purmo Compact,
 * Zehnder: hosts blocked by the network policy). They are typical orders of magnitude for
 * compact radiators of this type and height, entered so the per-room check can be used, and
 * are to be fine-tuned by the user from a real data sheet (e.g. Purmo "Kompaktheizkörper
 * Technische Spezifikation 1-2021", https://www.purmo.com/docs/P_TEC_KHK_1-2021_DE_210212_web.pdf).
 * Every row carries `unverified: true` until then; a test lists them.
 */
export interface PanelRadiatorRating {
  readonly panelType: PanelRadiatorType;
  readonly height_m: number;
  /** Output per metre length at 75/65/20 [W/m]. */
  readonly q_n_W_m: number;
  readonly exponent_n: number;
  readonly unverified?: true;
  readonly source?: string;
}

/** Catalogue heights [m]. */
export const PANEL_RADIATOR_HEIGHTS_M = [0.3, 0.4, 0.5, 0.6, 0.9] as const;

const TABLE: Readonly<Record<PanelRadiatorType, { n: number; q: readonly number[] }>> = {
  '10': { n: 1.26, q: [280, 360, 440, 510, 720] },
  '11': { n: 1.28, q: [410, 520, 630, 735, 1030] },
  '20': { n: 1.3, q: [450, 570, 680, 790, 1100] },
  '21': { n: 1.32, q: [560, 720, 870, 1010, 1420] },
  '22': { n: 1.33, q: [700, 910, 1110, 1340, 1860] },
  '33': { n: 1.34, q: [990, 1290, 1570, 1840, 2600] },
};

export const PANEL_RADIATOR_CATALOGUE: readonly PanelRadiatorRating[] = Object.entries(
  TABLE,
).flatMap(([panelType, { n, q }]) =>
  PANEL_RADIATOR_HEIGHTS_M.flatMap((height_m, i) => {
    const q_n_W_m = q[i];
    return q_n_W_m === undefined
      ? []
      : [
          {
            panelType: panelType as PanelRadiatorType,
            height_m,
            q_n_W_m,
            exponent_n: n,
            unverified: true as const,
          },
        ];
  }),
);

/**
 * Rating for a type and height. Between catalogue heights the output per metre is linearly
 * interpolated (assumption; outputs grow nearly linearly with height); outside the range
 * there is no rating.
 */
export function panelRadiatorRating(
  panelType: PanelRadiatorType,
  height_m: number,
): { q_n_W_m: number; exponent_n: number } | undefined {
  const rows = PANEL_RADIATOR_CATALOGUE.filter((r) => r.panelType === panelType);
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i];
    if (!a) continue;
    if (Math.abs(a.height_m - height_m) < 1e-6) return a;
    const b = rows[i + 1];
    if (b && height_m > a.height_m && height_m < b.height_m) {
      const t = (height_m - a.height_m) / (b.height_m - a.height_m);
      return { q_n_W_m: a.q_n_W_m + t * (b.q_n_W_m - a.q_n_W_m), exponent_n: a.exponent_n };
    }
  }
  return undefined;
}

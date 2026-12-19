import type { TFunction } from 'i18next';
import { fmtDec } from '../energy/energyFormat';
import type { ElementRow } from './elementRows';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

/** 8-point compass key of a plan azimuth (0 = north, clockwise). */
export function compassKey(azimuth_deg: number): (typeof COMPASS)[number] {
  const i = Math.round((((azimuth_deg % 360) + 360) % 360) / 45) % 8;
  return COMPASS[i] ?? 'N';
}

/** Short label of a list row: direction and length / size / area. */
export function rowLabel(row: ElementRow, t: TFunction): string {
  const parts: string[] = [];
  if (row.azimuth_deg !== undefined) parts.push(t(`compass.${compassKey(row.azimuth_deg)}`));
  if (row.length_m !== undefined) parts.push(`${fmtDec(row.length_m, 2)}\u00A0m`);
  if (row.size_m)
    parts.push(`${fmtDec(row.size_m.width, 2)} × ${fmtDec(row.size_m.height, 2)}\u00A0m`);
  if (row.ref.type !== 'wall' && row.ref.type !== 'opening' && row.area_m2 !== undefined)
    parts.push(`${fmtDec(row.area_m2, 1)}\u00A0m²`);
  return parts.join(' · ') || t(`elements.group.${row.ref.type}`);
}

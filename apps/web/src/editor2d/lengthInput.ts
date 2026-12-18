/**
 * Parses a length typed while drawing. Accepts metres with "." or "," as decimal separator
 * ("5.24", "5,24") and an optional unit suffix ("524 cm", "5240mm", "5.24 m").
 * Returns metres, or undefined if the text isn't a positive length.
 */
export function parseLength_m(text: string): number | undefined {
  const match = /^\s*(\d+(?:[.,]\d*)?|[.,]\d+)\s*(mm|cm|m)?\s*$/i.exec(text);
  if (!match?.[1]) return undefined;
  const value = Number(match[1].replace(',', '.'));
  const unit = (match[2] ?? 'm').toLowerCase();
  const factor = unit === 'mm' ? 0.001 : unit === 'cm' ? 0.01 : 1;
  const metres = value * factor;
  return metres > 0 && Number.isFinite(metres) ? metres : undefined;
}

/** Formats metres for display in German notation, e.g. 5.24 → "5,24 m". */
export function formatLength(m: number, digits = 2): string {
  return `${m.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })} m`;
}

/** Formats an area in m², e.g. 73.56 → "73,56 m²". */
export function formatArea(m2: number): string {
  return `${m2.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`;
}

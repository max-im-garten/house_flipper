/** Drawing area of the section charts in SVG user units (the SVG scales to the panel width). */
export const CHART = { width: 300, height: 140, x0: 30, x1: 296, y0: 6, y1: 124 } as const;

/** Minimum width of a layer band, so foils stay visible [user units]. */
export const MIN_LAYER_UNITS = 3;

/** Temperature axis of the temperature view [°C]; covers the Glaser winter climate (−5 … 20). */
export const TEMPERATURE_AXIS = { min: -10, max: 25, step: 10 } as const;

/** Colours of the temperature curve: warm red over violet to cold blue. */
export const TEMPERATURE_STOPS: readonly { theta_C: number; colour: string }[] = [
  { theta_C: 20, colour: '#dc2626' },
  { theta_C: 7.5, colour: '#9333ea' },
  { theta_C: -5, colour: '#2563eb' },
];

/** Linear map from [d0, d1] to [r0, r1]. */
export const linear =
  (d0: number, d1: number, r0: number, r1: number) =>
  (v: number): number =>
    r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/**
 * x positions of the n + 1 layer boundaries: band widths proportional to `weights`
 * (thickness or sd), each at least MIN_LAYER_UNITS wide, filling x0 … x1.
 */
export function boundaryXs(weights: readonly number[]): number[] {
  const span = CHART.x1 - CHART.x0;
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  const raw = weights.map((w) => Math.max(MIN_LAYER_UNITS, (w / total) * span));
  const scale = span / (raw.reduce((s, w) => s + w, 0) || 1);
  return raw.reduce<number[]>(
    (xs, w) => [...xs, (xs[xs.length - 1] ?? CHART.x0) + w * scale],
    [CHART.x0],
  );
}

/** Tick values from min to max (inclusive) in steps. */
export function ticks(min: number, max: number, step: number): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v);
  return out;
}

/** Smallest multiple of `step` that is ≥ v (at least one step). */
export const niceMax = (v: number, step: number): number =>
  Math.max(step, Math.ceil(v / step) * step);

/** Gradient stop offset (0 at the top of the axis) for a value on a y axis from min to max. */
export const stopOffset = (v: number, min: number, max: number): number =>
  Math.min(1, Math.max(0, (max - v) / (max - min)));

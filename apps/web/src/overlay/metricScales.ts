import { MIN_F_RSI, type ElementMetrics } from '@hf/energy';
import type { GlaserVerdict } from '@hf/physics';

/** What the heatmap overlay colours elements by. */
export type OverlayMetric =
  'none' | 'U' | 'q' | 'surfaceTemp' | 'condensate' | 'roomLoad' | 'roomTemp';

export const OVERLAY_METRICS: readonly OverlayMetric[] = [
  'none',
  'U',
  'q',
  'surfaceTemp',
  'condensate',
  'roomLoad',
  'roomTemp',
];

/**
 * Sequential one-hue ramp, light → dark (validated default ramp of the dataviz method, steps
 * 100…700). Darker always means worse: more loss, or a colder surface.
 */
export const RAMP: readonly string[] = [
  '#cce3fd',
  '#b6d5f8',
  '#9dc8f7',
  '#84b9f3',
  '#6aabf1',
  '#519ced',
  '#338ced',
  '#257de0',
  '#2370cd',
  '#1b64be',
  '#1757ac',
  '#0f4a96',
  '#0e3d7e',
];

/** Elements the metric does not apply to (interior walls, ground contact for θ_si, ...). */
export const NEUTRAL = '#e5e5e5';

/** Reserved status colours (good / warning / critical); always shown with a label. */
export const STATUS = { good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d' } as const;
export type Status = keyof typeof STATUS;

export interface RampScale {
  readonly kind: 'ramp';
  readonly min: number;
  readonly max: number;
  readonly log: boolean;
  /** True if low values are worse (darker), e.g. surface temperature. */
  readonly reversed: boolean;
  readonly unit: string;
  readonly ticks: readonly number[];
}

export interface StatusScale {
  readonly kind: 'status';
  readonly statuses: readonly Status[];
}

export type MetricScale = RampScale | StatusScale;

/** Fixed absolute scales, so colours stay comparable between projects and edits. */
export const SCALES: Record<Exclude<OverlayMetric, 'none'>, MetricScale> = {
  U: {
    kind: 'ramp',
    min: 0.1,
    max: 3,
    log: true,
    reversed: false,
    unit: 'W/(m²K)',
    ticks: [0.1, 0.3, 1, 3],
  },
  q: {
    kind: 'ramp',
    min: 2,
    max: 100,
    log: true,
    reversed: false,
    unit: 'W/m²',
    ticks: [2, 10, 30, 100],
  },
  surfaceTemp: {
    kind: 'ramp',
    min: 10,
    max: 20,
    log: false,
    reversed: true,
    unit: '°C',
    ticks: [10, 12.5, 15, 17.5, 20],
  },
  roomLoad: {
    kind: 'ramp',
    min: 0,
    max: 150,
    log: false,
    reversed: false,
    unit: 'W/m²',
    ticks: [0, 50, 100, 150],
  },
  /** Simulated room air temperature at the time of the "Verlauf" tab; colder = darker. */
  roomTemp: {
    kind: 'ramp',
    min: 10,
    max: 22,
    log: false,
    reversed: true,
    unit: '°C',
    ticks: [10, 14, 18, 22],
  },
  condensate: { kind: 'status', statuses: ['good', 'warning', 'critical'] },
};

/** Position 0…1 of a value on a ramp scale (clamped; 1 = darkest). */
export function rampPosition(scale: RampScale, value: number): number {
  const f = (v: number) => (scale.log ? Math.log(Math.max(v, 1e-9)) : v);
  const t = (f(value) - f(scale.min)) / (f(scale.max) - f(scale.min));
  const clamped = Math.min(1, Math.max(0, t));
  return scale.reversed ? 1 - clamped : clamped;
}

/** Ramp colour of a value: the nearest of the 13 steps. */
export function rampColour(scale: RampScale, value: number): string {
  const i = Math.round(rampPosition(scale, value) * (RAMP.length - 1));
  return RAMP[i] ?? NEUTRAL;
}

/** Condensation state per DIN 4108-3: none, dries out within the limits, or not acceptable. */
export function condensateStatus(verdict: GlaserVerdict): Status {
  if (verdict === 'noCondensation') return 'good';
  return verdict === 'ok' ? 'warning' : 'critical';
}

/** Colour of an element for a metric; undefined if the metric does not apply to it. */
export function elementColour(
  metric: Exclude<OverlayMetric, 'none' | 'roomLoad' | 'roomTemp'>,
  m: ElementMetrics | undefined,
): string | undefined {
  if (!m) return undefined;
  switch (metric) {
    case 'U':
      return rampColour(SCALES.U as RampScale, m.U_W_m2K);
    case 'q':
      return m.q_W_m2 === undefined ? undefined : rampColour(SCALES.q as RampScale, m.q_W_m2);
    case 'surfaceTemp':
      if (m.theta_si_C === undefined || m.fRsi === undefined) return undefined;
      // DIN 4108-2:2013 §6.2.1: f_Rsi < 0.70 means mould risk at the design conditions.
      return m.fRsi < MIN_F_RSI
        ? STATUS.critical
        : rampColour(SCALES.surfaceTemp as RampScale, m.theta_si_C);
    case 'condensate':
      return m.glaserVerdict === undefined ? undefined : STATUS[condensateStatus(m.glaserVerdict)];
  }
}

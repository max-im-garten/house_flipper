import type { ElementMetrics } from '@hf/energy';
import { describe, expect, it } from 'vitest';
import {
  condensateStatus,
  elementColour,
  RAMP,
  rampColour,
  rampPosition,
  SCALES,
  STATUS,
  type RampScale,
} from './metricScales';

const U = SCALES.U as RampScale;
const theta = SCALES.surfaceTemp as RampScale;

const metrics = (patch: Partial<ElementMetrics>): ElementMetrics => ({
  U_W_m2K: 0.3,
  H_W_K: 10,
  area_m2: 30,
  q_W_m2: 10,
  theta_si_C: 18,
  fRsi: 0.92,
  condensate_kg_m2: undefined,
  glaserVerdict: 'noCondensation',
  ...patch,
});

describe('ramp scales', () => {
  it('maps the ends of the scale to the lightest and darkest step, clamped', () => {
    expect(rampColour(U, 0.1)).toBe(RAMP[0]);
    expect(rampColour(U, 3)).toBe(RAMP.at(-1));
    expect(rampColour(U, 10)).toBe(RAMP.at(-1));
    expect(rampColour(U, 0.01)).toBe(RAMP[0]);
  });

  it('is logarithmic for U: the geometric mean sits in the middle', () => {
    expect(rampPosition(U, Math.sqrt(0.1 * 3))).toBeCloseTo(0.5, 12);
  });

  it('shows colder surfaces darker', () => {
    expect(rampPosition(theta, 10)).toBe(1);
    expect(rampPosition(theta, 20)).toBe(0);
  });
});

describe('elementColour', () => {
  it('marks mould risk (f_Rsi < 0.70) with the critical status colour', () => {
    expect(elementColour('surfaceTemp', metrics({ fRsi: 0.65, theta_si_C: 11.25 }))).toBe(
      STATUS.critical,
    );
    expect(elementColour('surfaceTemp', metrics({}))).toBe(rampColour(theta, 18));
  });

  it('returns undefined where the metric does not apply', () => {
    expect(elementColour('q', metrics({ q_W_m2: undefined }))).toBeUndefined();
    expect(elementColour('U', undefined)).toBeUndefined();
    expect(elementColour('condensate', metrics({ glaserVerdict: undefined }))).toBeUndefined();
  });

  it('maps Glaser verdicts to status', () => {
    expect(condensateStatus('noCondensation')).toBe('good');
    expect(condensateStatus('ok')).toBe('warning');
    expect(condensateStatus('tooMuchCondensate')).toBe('critical');
    expect(condensateStatus('doesNotDryOut')).toBe('critical');
  });
});

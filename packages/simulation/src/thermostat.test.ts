import { describe, expect, it } from 'vitest';
import { controlHeaters } from './thermostat';

describe('proportional thermostat', () => {
  // One room: θ = θ0 + s·Q with s = 0.01 K/W; band 1 K, Q_max 1000 W.
  const one = (theta0_C: number) =>
    controlHeaters({
      theta0_C: [theta0_C],
      s_K_W: [[0.01]],
      setpoint_C: [20],
      maxPower_W: [1000],
      band_K: [1],
    })[0];

  it('settles inside the band: Q = 1000·(20.5 − θ) with θ = θ0 + 0.01·Q', () => {
    // θ0 = 15: Q = 1000·(5.5 − 0.01 Q) → Q = 5500 / 11 = 500 W, θ = 20.0 °C
    expect(one(15)).toBeCloseTo(500, 9);
  });

  it('clips at full power and at zero', () => {
    expect(one(0)).toBe(1000);
    expect(one(21)).toBe(0);
  });

  it('couples rooms through the responses', () => {
    const q = controlHeaters({
      theta0_C: [15, 15],
      s_K_W: [
        [0.01, 0.002],
        [0.002, 0.01],
      ],
      setpoint_C: [20, 20],
      maxPower_W: [1000, 0],
      band_K: [1, 1],
    });
    expect(q[1]).toBe(0);
    expect(q[0]).toBeCloseTo(500, 9);
  });
});

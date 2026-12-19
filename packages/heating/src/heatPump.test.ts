import { describe, expect, it } from 'vitest';
import { heatPumpSPF } from './heatPump';

describe('heatPumpSPF', () => {
  // Fraunhofer ISE WPsmart im Bestand (2020): air-water mean 3.1, brine-water mean 4.1.
  it('reproduces the field means at the 45 °C reference flow temperature', () => {
    expect(heatPumpSPF('heatPumpAir', 45)).toBeCloseTo(3.1, 2);
    expect(heatPumpSPF('heatPumpBrine', 45)).toBeCloseTo(4.1, 2);
  });

  it('stays inside the reported field ranges (air 2.5 … 3.8 at 40 … 55 °C)', () => {
    expect(heatPumpSPF('heatPumpAir', 55)).toBeGreaterThanOrEqual(2.5);
    expect(heatPumpSPF('heatPumpAir', 35)).toBeLessThanOrEqual(4.0);
    // WP-QS im Bestand (2025): ground-source range 3.6 … 5.4
    expect(heatPumpSPF('heatPumpBrine', 55)).toBeGreaterThanOrEqual(3.3);
    expect(heatPumpSPF('heatPumpBrine', 35)).toBeLessThanOrEqual(5.4);
  });

  it('falls with rising flow temperature', () => {
    for (const kind of ['heatPumpAir', 'heatPumpBrine', 'heatPumpWater'] as const) {
      expect(heatPumpSPF(kind, 35)).toBeGreaterThan(heatPumpSPF(kind, 55));
    }
  });

  it('gains roughly 2 … 3 % per kelvin lower flow temperature', () => {
    const perK = (heatPumpSPF('heatPumpAir', 35) / heatPumpSPF('heatPumpAir', 55)) ** (1 / 20) - 1;
    expect(perK).toBeGreaterThan(0.015);
    expect(perK).toBeLessThan(0.035);
  });

  it('orders air < brine < water at equal flow temperature', () => {
    for (const t of [35, 45, 55]) {
      expect(heatPumpSPF('heatPumpAir', t)).toBeLessThan(heatPumpSPF('heatPumpBrine', t));
      expect(heatPumpSPF('heatPumpBrine', t)).toBeLessThan(heatPumpSPF('heatPumpWater', t));
    }
  });
});

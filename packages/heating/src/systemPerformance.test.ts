import { describe, expect, it } from 'vitest';
import { DEFAULT_ENERGY_SETTINGS, type HeatingSystem } from '@hf/model';
import { systemPerformance, type SystemInput } from './systemPerformance';
import { heatPumpSPF } from './heatPump';

const BASE_HEATING: HeatingSystem = {
  ...DEFAULT_ENERGY_SETTINGS.heating,
  generator: { kind: 'gasCondensing', installYear: 2015 },
};

function input(
  heating: Partial<HeatingSystem> = {},
  extra: Partial<SystemInput> = {},
): SystemInput {
  return {
    heating: { ...BASE_HEATING, ...heating },
    ventilation: { kind: 'window' },
    Q_h_kWh: 24000,
    Q_w_kWh: 1875,
    netFloorArea_m2: 150,
    ...extra,
  };
}

function carrierKWh(result: ReturnType<typeof systemPerformance>, carrier: string): number {
  return result.finalEnergy.find((e) => e.carrier === carrier)?.kWh ?? 0;
}

describe('hand-calculated example: gas condensing boiler in an existing house', () => {
  // A_N = 150 m², Q_h = 24000, Q_w = 12.5·150 = 1875 kWh/a, radiators 55/45, pipes inside,
  // no balancing, central hot water without circulation, window ventilation.
  // Emission 3·150 = 450, heating distribution 2·150 = 300, DHW distribution 3·150 = 450,
  // DHW storage 3·150 = 450. Generator heat = 24000+450+300 + 1875+450+450 = 27525 kWh.
  // e_g (return 45 °C) = 1.05 -> gas = 27525·1.05 = 28901.25 kWh.
  // Auxiliary = (0.4 pump + 0.5 generator)·150 = 135 kWh electricity.
  // Primary = 28901.25·1.1 + 135·1.8 = 32034.375; CO2 = 28901.25·0.240 + 135·0.560 = 7011.9 kg;
  // costs = 28901.25·0.121 + 135·0.396 = 3550.51 EUR.
  const result = systemPerformance(input());

  it('matches the hand calculation', () => {
    expect(carrierKWh(result, 'gas')).toBeCloseTo(28901.25, 6);
    expect(carrierKWh(result, 'electricity')).toBeCloseTo(135, 6);
    expect(result.finalEnergyTotal_kWh).toBeCloseTo(29036.25, 6);
    expect(result.primaryEnergy_kWh).toBeCloseTo(32034.375, 6);
    expect(result.co2_kg).toBeCloseTo(7011.9, 6);
    expect(result.costs_EUR).toBeCloseTo(3550.511, 2);
    expect(result.expenditureFactor).toBeCloseTo(29036.25 / 25875, 8);
    expect(result.losses_kWh.generation).toBeCloseTo(27525 * 0.05, 6);
    expect(result.losses_kWh.storage).toBe(450);
    expect(result.losses_kWh.distribution).toBe(750);
    expect(result.losses_kWh.emission).toBe(450);
    expect(result.seasonalPerformanceFactor).toBeUndefined();
  });
});

describe('energy accounting', () => {
  it('boilers: fuel = useful heat + losses (within 0.5 %)', () => {
    const r = systemPerformance(
      input({ generator: { kind: 'gasLowTemperature', installYear: 1985 } }),
    );
    const l = r.losses_kWh;
    const balance = 24000 + 1875 + l.emission + l.distribution + l.storage + l.generation;
    expect(Math.abs(carrierKWh(r, 'gas') - balance) / balance).toBeLessThan(0.005);
  });

  it('heat pumps: electricity = heat / SPF + auxiliary', () => {
    const heating: Partial<HeatingSystem> = {
      generator: { kind: 'heatPumpAir' },
      flowTemp_C: 35,
      returnTemp_C: 28,
      emitters: 'underfloor',
    };
    const r = systemPerformance(input(heating));
    // heating heat: 24000 + (2 emission + 2 distribution)·150 = 24600 at SPF(35 °C)
    // hot water: 1875 + (3+3)·150 = 2775 at SPF(55 °C); auxiliary 0.4·150 = 60 kWh
    const expected =
      24600 / heatPumpSPF('heatPumpAir', 35) + 2775 / heatPumpSPF('heatPumpAir', 55) + 60;
    expect(carrierKWh(r, 'electricity')).toBeCloseTo(expected, 6);
    expect(r.seasonalPerformanceFactor).toBeCloseTo((24600 + 2775) / (expected - 60), 8);
  });

  it('primary energy and CO2 are the sums of carrier·factor', () => {
    const r = systemPerformance(
      input({ generator: { kind: 'oilCondensing' } }, { ventilation: { kind: 'balanced' } }),
    );
    const oil = carrierKWh(r, 'oil');
    const el = carrierKWh(r, 'electricity');
    expect(r.primaryEnergy_kWh).toBeCloseTo(oil * 1.1 + el * 1.8, 6);
    expect(r.co2_kg).toBeCloseTo((oil * 310 + el * 560) / 1000, 6);
  });

  it('uses project prices over the defaults', () => {
    const r = systemPerformance(input(), { gas: 0.2, electricity: 0.5 });
    expect(r.costs_EUR).toBeCloseTo(28901.25 * 0.2 + 135 * 0.5, 6);
  });
});

describe('behaviour', () => {
  const total = (heating: Partial<HeatingSystem>, extra: Partial<SystemInput> = {}): number =>
    systemPerformance(input(heating, extra)).finalEnergyTotal_kWh;

  it('older boilers need more final energy than new condensing boilers', () => {
    expect(total({ generator: { kind: 'gasLowTemperature', installYear: 1985 } })).toBeGreaterThan(
      total({ generator: { kind: 'gasLowTemperature', installYear: 2005 } }),
    );
    expect(total({ generator: { kind: 'gasLowTemperature', installYear: 2005 } })).toBeGreaterThan(
      total({}),
    );
  });

  it('condensing benefit shrinks at high return temperatures', () => {
    expect(total({ returnTemp_C: 30 })).toBeLessThan(total({ returnTemp_C: 55 }));
  });

  it('distribution outside the envelope and circulation raise the demand', () => {
    expect(total({ distributionInsideEnvelope: false })).toBeGreaterThan(total({}));
    expect(total({ hotWater: { kind: 'central', circulation: true } })).toBeGreaterThan(total({}));
  });

  it('hydraulic balancing gives a small improvement', () => {
    const saving = total({}) - total({ hydraulicallyBalanced: true });
    expect(saving).toBeGreaterThan(0);
    expect(saving / total({})).toBeLessThan(0.02);
  });

  it('heat pump SPF falls with flow temperature', () => {
    const at = (t: number): number | undefined =>
      systemPerformance(input({ generator: { kind: 'heatPumpAir' }, flowTemp_C: t }))
        .seasonalPerformanceFactor;
    expect(at(35)).toBeGreaterThan(at(55) ?? Infinity);
  });

  it('solar thermal covers 55 % of the hot-water generator load', () => {
    const solar = systemPerformance(input({ solarThermal: true }));
    const plain = systemPerformance(input());
    // generator heat saved: 0.55·2775 = 1526.25 kWh at e_g 1.05
    expect(carrierKWh(plain, 'gas') - carrierKWh(solar, 'gas')).toBeCloseTo(1526.25 * 1.05, 6);
  });

  it('balanced ventilation needs fan electricity, exhaust air half, windows none', () => {
    const el = (kind: 'window' | 'exhaustAir' | 'balanced'): number =>
      carrierKWh(systemPerformance(input({}, { ventilation: { kind } })), 'electricity');
    // 0.45 Wh/m³ · 1.0 m³/(h·m²) · 8760 h = 3.942 kWh/(m²a) -> 591.3 kWh at 150 m²
    expect(el('balanced') - el('window')).toBeCloseTo(591.3, 6);
    expect(el('exhaustAir') - el('window')).toBeCloseTo(295.65, 6);
  });

  it('electric instantaneous hot water uses electricity directly without DHW losses', () => {
    const r = systemPerformance(
      input({ hotWater: { kind: 'electricInstantaneous', circulation: false } }),
    );
    // gas: (24000 + 450 + 300)·1.05; electricity: 1875 + 135
    expect(carrierKWh(r, 'gas')).toBeCloseTo(24750 * 1.05, 6);
    expect(carrierKWh(r, 'electricity')).toBeCloseTo(1875 + 135, 6);
    expect(r.losses_kWh.storage).toBe(0);
  });

  it('direct-electric heating converts 1:1', () => {
    const r = systemPerformance(input({ generator: { kind: 'electricDirect' } }));
    expect(carrierKWh(r, 'electricity')).toBeCloseTo(27525 + 135, 6);
    expect(carrierKWh(r, 'gas')).toBe(0);
  });
});

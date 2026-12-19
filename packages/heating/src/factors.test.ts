import { describe, expect, it } from 'vitest';
import {
  CO2_FACTORS_G_KWH,
  DEFAULT_PRICES_EUR_KWH,
  GENERATOR_CARRIER,
  PRIMARY_ENERGY_FACTORS,
} from './factors';
import { hotWaterDemand_kWh } from './hotWater';
import { efficiencyClass } from './efficiencyClass';

describe('GEG factor tables', () => {
  it('primary energy factors equal GEG 2024 Anlage 4', () => {
    expect(PRIMARY_ENERGY_FACTORS).toEqual({
      oil: 1.1, // Nr. 1
      gas: 1.1, // Nr. 2
      lpg: 1.1, // Nr. 3
      wood: 0.2, // Nr. 8
      electricity: 1.8, // Nr. 9
      districtHeating: 0.7, // DIN V 18599-1 flat rate, CHP
    });
  });

  it('CO2 factors equal GEG 2024 Anlage 9', () => {
    expect(CO2_FACTORS_G_KWH).toEqual({
      oil: 310,
      gas: 240,
      lpg: 270,
      wood: 20,
      electricity: 560,
      districtHeating: 180,
    });
  });

  it('has a positive default price for every carrier, electricity the dearest per kWh', () => {
    for (const price of Object.values(DEFAULT_PRICES_EUR_KWH)) expect(price).toBeGreaterThan(0);
    expect(DEFAULT_PRICES_EUR_KWH.electricity).toBeGreaterThan(DEFAULT_PRICES_EUR_KWH.gas);
  });

  it('maps heat pumps to electricity and boilers to their fuel', () => {
    expect(GENERATOR_CARRIER.heatPumpAir).toBe('electricity');
    expect(GENERATOR_CARRIER.gasCondensing).toBe('gas');
    expect(GENERATOR_CARRIER.oilLowTemperature).toBe('oil');
    expect(GENERATOR_CARRIER.pelletBoiler).toBe('wood');
    expect(GENERATOR_CARRIER.districtHeating).toBe('districtHeating');
  });
});

describe('hotWaterDemand_kWh', () => {
  it('is 12.5 kWh/(m²a) (DIN V 4701-10): 150 m² -> 1875 kWh', () => {
    expect(hotWaterDemand_kWh(150)).toBe(1875);
    expect(hotWaterDemand_kWh(-1)).toBe(0);
  });
});

describe('efficiencyClass (GEG 2024 Anlage 10)', () => {
  const cases: [number, string][] = [
    [0, 'A+'],
    [30, 'A+'],
    [30.1, 'A'],
    [50, 'A'],
    [50.1, 'B'],
    [75, 'B'],
    [75.1, 'C'],
    [100, 'C'],
    [100.1, 'D'],
    [130, 'D'],
    [130.1, 'E'],
    [160, 'E'],
    [160.1, 'F'],
    [200, 'F'],
    [200.1, 'G'],
    [250, 'G'],
    [250.1, 'H'],
    [400, 'H'],
  ];
  it.each(cases)('%f kWh/(m²a) -> %s', (value, cls) => {
    expect(efficiencyClass(value)).toBe(cls);
  });
});

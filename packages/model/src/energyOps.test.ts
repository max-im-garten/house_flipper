import { describe, expect, it } from 'vitest';
import { DEFAULT_ENERGY_SETTINGS } from './energyTypes';
import {
  setEnergyPrice,
  updateEnergySettings,
  updateHeatGenerator,
  updateHeatingSystem,
  updateVentilation,
} from './energyOps';
import { createProject } from './projectOps';
import { parseProject, serializeProject } from './serialization';

describe('energy settings', () => {
  it('start with the defaults and survive a save/open round trip', () => {
    const p = updateEnergySettings(createProject('P', 'EG'), { postcode: '14467' });
    expect(p.energy.heating).toEqual(DEFAULT_ENERGY_SETTINGS.heating);
    const parsed = parseProject(serializeProject(p));
    expect(parsed.ok && parsed.project.energy.postcode).toBe('14467');
  });

  it('patch the heating system without touching the rest', () => {
    const p = updateHeatingSystem(createProject('P', 'EG'), {
      generator: { kind: 'heatPumpAir' },
      flowTemp_C: 35,
    });
    expect(p.energy.heating.generator.kind).toBe('heatPumpAir');
    expect(p.energy.heating.emitters).toBe('radiators');
    expect(p.energy.ventilation).toEqual(DEFAULT_ENERGY_SETTINGS.ventilation);
  });
});

describe('optional energy settings', () => {
  const base = createProject('P', 'EG');

  it('set and clear the design temperature override', () => {
    const set = updateEnergySettings(base, { designOutdoorTemp_C: -14 });
    expect(set.energy.designOutdoorTemp_C).toBe(-14);
    expect(updateEnergySettings(set, { designOutdoorTemp_C: undefined }).energy).not.toHaveProperty(
      'designOutdoorTemp_C',
    );
  });

  it('set and clear a measured n50', () => {
    const set = updateVentilation(base, { kind: 'balanced', n50_per_h: 1.5, heatRecovery: 0.8 });
    expect(set.energy.ventilation).toEqual({ kind: 'balanced', n50_per_h: 1.5, heatRecovery: 0.8 });
    const cleared = updateVentilation(set, { n50_per_h: undefined });
    expect(cleared.energy.ventilation).toEqual({ kind: 'balanced', heatRecovery: 0.8 });
  });

  it('change the generator kind and keep its install year', () => {
    const set = updateHeatGenerator(base, { installYear: 1995 });
    const changed = updateHeatGenerator(set, { kind: 'oilLowTemperature' });
    expect(changed.energy.heating.generator).toEqual({
      kind: 'oilLowTemperature',
      installYear: 1995,
    });
  });

  it('set and clear a price', () => {
    const set = setEnergyPrice(base, 'gas', 0.1);
    expect(set.energy.prices).toEqual({ gas: 0.1 });
    expect(setEnergyPrice(set, 'gas', undefined).energy.prices).toEqual({});
  });
});

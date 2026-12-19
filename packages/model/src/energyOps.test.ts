import { describe, expect, it } from 'vitest';
import { DEFAULT_ENERGY_SETTINGS } from './energyTypes';
import { updateEnergySettings, updateHeatingSystem } from './energyOps';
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

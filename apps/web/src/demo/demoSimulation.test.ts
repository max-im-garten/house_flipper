import { climateForPostcode } from '@hf/climate';
import { seedCatalogue } from '@hf/materials-db';
import { updateHeatingSystem } from '@hf/model';
import { annualScenario, coldSnapScenario, simModelFromProject, simulate } from '@hf/simulation';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from './demoHouse';

const house = buildDemoHouse((key) => key);
const cat = seedCatalogue();
const site = climateForPostcode(house.energy.postcode);
const mean = (a: Float32Array, from: number, to: number) =>
  a.slice(from, to).reduce((s, v) => s + v, 0) / (to - from);

describe('transient simulation of the demo house', () => {
  it('runs a whole year in under 10 s and closes the energy balance within 0.5 %', () => {
    const t0 = performance.now();
    const { model, idealHeaterRooms } = simModelFromProject(house, cat);
    const r = simulate(model, annualScenario(site.region));
    expect(performance.now() - t0).toBeLessThan(10_000);
    expect(idealHeaterRooms).toEqual([]);
    const e = r.energy;
    const input = e.heating_J + e.gains_J;
    expect(Math.abs(input - e.stored_J - e.lost_J) / input).toBeLessThan(0.005);
    // Rooms with enough emitters hold their setpoint in January (within the thermostat band).
    const living =
      r.roomTemp_C[
        r.roomIds.findIndex(
          (id) => model.rooms.find((m) => m.id === id)?.name === 'demo.room.living',
        )
      ];
    expect(mean(living ?? new Float32Array(1), 0, 744)).toBeGreaterThan(19.4);
    // Annual heating in the range of the stage-4 monthly balance (18 MWh; the simulation heats
    // the bathrooms to 24 °C and the balance assumes 19 °C everywhere).
    expect(e.heating_J / 3.6e9).toBeGreaterThan(12);
    expect(e.heating_J / 3.6e9).toBeLessThan(36);
  });

  it('cold snap: at 55/45 every room holds its setpoint, at 45/35 the small radiators do not', () => {
    const ok = simModelFromProject(house, cat).model;
    const short = simModelFromProject(
      updateHeatingSystem(house, { flowTemp_C: 45, returnTemp_C: 35 }),
      cat,
    ).model;
    const at = (m: typeof ok) => simulate(m, coldSnapScenario(-12.3, 9, 3));
    const a = at(ok);
    const b = at(short);
    const living = ok.rooms.findIndex((r) => r.name === 'demo.room.living');
    expect(a.roomTemp_C[living]?.[71]).toBeGreaterThan(19.4);
    expect(b.roomTemp_C[living]?.[71]).toBeLessThan(18);
  });

  it('night setback "heating off" cools the rooms at night and heats them up again', () => {
    const { model } = simModelFromProject(house, cat);
    const r = simulate(model, coldSnapScenario(-5, 9, 2, { from_h: 22, to_h: 6 }));
    const living = r.roomTemp_C[model.rooms.findIndex((m) => m.name === 'demo.room.living')];
    const at = (h: number) => living?.[24 + h] ?? 0;
    expect(at(5)).toBeLessThan(at(21) - 2); // end of the night vs evening
    expect(at(12)).toBeGreaterThan(19); // recovered by midday
  });
});

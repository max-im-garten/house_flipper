# @hf/simulation

Pure TypeScript. Transient heat simulation of the building: an RC network built from the model, integrated with an implicit (backward) Euler scheme. Runs in Node tests and (stage 5.3) in a Web Worker.

## Pipeline

1. `simModelFromProject(project, catalogue)` → `SimModel`: one well-mixed air node per room (all detected rooms; air + furniture capacity), opaque elements as layer chains, windows/doors as resistances, ventilation and thermal bridges as conductances to the outdoor air, internal gains 5 W/m² and solar gains through windows into the room air.
2. `buildNetwork(model)` → nodes, conductances, boundary links and heaters.
3. `simulate(model, scenario)` → hourly room temperatures, heating power per room, optional element node temperatures, energy sums.

## Method

| Part            | Method                                                                                                                                                                                                                         | Source                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Solver          | Backward Euler, `(C/Δt + K)·θ⁺ = C/Δt·θ + G_b·θ_b + Q`, matrix factorised once (sparse LDLᵀ, chain nodes first, room air nodes last)                                                                                           | Patankar 1980 §4.3; Golub & Van Loan §4.1.2                          |
| Elements        | Each layer split into cells ≤ 5 cm (≤ 8 per layer); node at each cell centre; foils and air layers massless. Layer resistances are scaled so R_si + ΣR + R_se = 1/U of stage 4, so the steady state equals stage 4             | —                                                                    |
| Heat capacity   | ρ·c·d from the catalogue; missing ρ/c use category fallbacks (assumption) and are reported in `assumedMass`                                                                                                                    | —                                                                    |
| Air node        | ρ_a·c_a = 1200 J/(m³K) · V + furniture 10 kJ/(m²K) · A                                                                                                                                                                         | DIN EN ISO 13790 §9.3.1, DIN EN ISO 52016-1 Annex B (both to verify) |
| Thermostat      | Proportional, band 1 K centred on the setpoint, solved implicitly with the step (superposition of unit heater responses, active set for the limits 0 … Q_max)                                                                  | DIN EN 215 (band)                                                    |
| Heater size     | Output of the room's emitters at the system flow/return temperatures (`@hf/heating`); a room without emitters gets an ideal heater sized to its design heat load (or 100 W/m² without one) and is listed in `idealHeaterRooms` | —                                                                    |
| Underfloor      | Its share of the heat goes into the first node of the room's floor slabs                                                                                                                                                       | —                                                                    |
| Ventilation     | `annual`: n = 0.7 / 0.6 h⁻¹ (DIN V 4108-6 Tab. D.3), with heat recovery; `design`: stage-4 design air flow (DIN EN 12831-1)                                                                                                    |                                                                      |
| Ground          | Boundary at the annual mean outdoor temperature with the floor U (× G_w); f_g1 = 1.45 of DIN EN 12831-1 is left out because the simulation runs through the year. No ISO 13370 ground dynamics                                 | simplification                                                       |
| Unheated spaces | Boundary at θ_e + (1 − b_u)·(θ_set − θ_e), b_u = 0.5 as in stage 4                                                                                                                                                             | DIN EN 12831-1                                                       |
| Climate         | Hourly temperature from the TRY monthly means (linear between mid-month values, ±4 K daily cosine, min 03:00); irradiation as a half sine between sunrise and sunset per day                                                   | own synthesis, see `climate.ts`                                      |
| Cold snap       | Design outdoor temperature held constant, overcast, after 10 days at the same conditions                                                                                                                                       | own test case                                                        |

## Checks (automated)

- Single-layer wall step response vs. the analytical series solution (Carslaw & Jaeger §3.3).
- Energy conservation: heat in = stored + lost, to rounding (the AT asks for 0.5 %).
- Steady state equals the stage-4 room heat load Φ_T + Φ_V for the same surfaces (`steadyState.test.ts`).
- One year of the demo house in Node: about 0.3 s (AT: < 10 s, `apps/web/src/demo/demoSimulation.test.ts`).

## Known differences to stage 4

- The monthly balance (DIN V 4108-6) uses 19 °C everywhere and a utilisation factor; the simulation uses the room setpoints (bathrooms 24 °C) through the whole year, so annual heating comes out higher (demo house: ~24 MWh vs. 18 MWh).
- The design heat load includes f_g1 = 1.45 for the ground; the simulation does not (demo house steady state at −12.3 °C: ~8.1 kW vs. 9.2 kW).
- A slab between two rooms is taken from the upper room's floor construction; stage 4 uses each side's own lookup.

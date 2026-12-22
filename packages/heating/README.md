# @hf/heating

Pure TypeScript. From annual useful heat for heating (Q_h) and hot water (Q_w) it derives final energy per carrier (incl. auxiliary electricity), primary energy, CO2, costs and the GEG efficiency class.

## Method

Simplified DIN V 4701-10 balance, per carrier, in this order:

1. Emission, distribution and storage losses are added to Q_h / Q_w (`losses.ts`).
2. Solar thermal covers 55 % of the hot-water generator load (50 to 60 % per Verbraucherzentrale RLP / co2online).
3. Generator: boilers, district heating, wood, direct electric use a tabulated expenditure factor `e_g` (`generator.ts`); heat pumps use an SPF (`heatPump.ts`), with hot water at max(flow, 55 °C).
4. Auxiliary electricity (pumps, generator, ventilation fans) is added.
5. Primary energy, CO2 and costs are sums of carrier energy times factor.

## Room emitters (stage 5)

`emitterOutput.ts`, `underfloorOutput.ts`, `roomEmitterOutput.ts`: output of the heat emitters of a room at the current flow/return temperatures, for the per-room coverage check and the transient simulation.

- Radiators and "other" emitters: DIN EN 442-2 characteristic Φ = Φ_n · (ΔT_ln / 49.83 K)^n, rated at 75/65/20. Degenerate cases: θ_V ≤ θ_i → 0; θ_R ≤ θ_i → (θ_V − θ_i)/2; θ_V = θ_R → θ_V − θ_i.
- Underfloor: DIN EN 1264-2 §6.4 (q linear in Δθ_H) from a design value the user enters, capped by the base characteristic q = 8.92 · (θ_F,max − θ_i)^1.1 with θ_F,max = 29 °C (bathrooms 33 °C).
- Panel radiator catalogue (`panelRadiatorCatalogue.ts`): types 10/11/20/21/22/33 × heights 300/400/500/600/900 mm. **All values are unverified** (no data sheet was reachable from the cloud session); they are typical orders of magnitude, to be fine-tuned by the user from a manufacturer table. Between heights the output per metre is interpolated linearly.

## Sources

| Table                    | Source                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Primary energy factors   | GEG 2024 Anlage 4 (Nr. 1, 2, 3, 8, 9); district heating 0.7 = DIN V 18599-1:2018-09 flat rate for fossil CHP (GEG gives no fixed value)    |
| CO2 factors              | GEG 2024 Anlage 9 Nr. 3 (Nr. 1, 2, 3, 11, 12); district heating Nr. 21 (CHP >= 70 %, gas/oil) 180 g/kWh                                    |
| Efficiency class         | GEG 2024 Anlage 10                                                                                                                         |
| Hot water 12.5 kWh/(m²a) | DIN V 4701-10:2003-08 (standard value, Wohngebäude)                                                                                        |
| Boiler e_g               | DIN V 4701-10 Tab. C.3-4b..f, row A_N = 100 m², via Schulungsstelle Traunstein; other generators from the delta-q Kurzbeschreibung ranges  |
| Loss ranges              | DIN V 4701-10 summary (delta-q Kurzbeschreibung, Tabelle 5)                                                                                |
| Heat pump SPF            | calibrated on Fraunhofer ISE WPsmart im Bestand (2020): air 3.1, brine 4.1; cross-check WP-QS im Bestand (2025): 3.4 / 4.3, range 2.6..5.4 |
| Prices                   | BDEW 2025 (electricity, gas), Verivox 2025 (oil), co2online June 2026 (LPG), DEPV Jan 2026 (pellets), AGFW 1 Jan 2026 (district heating)   |

## Simplifications and assumptions (not from a standard)

- `e_g` ignores A_N and boiler location. Boilers installed before 1990 count as constant-temperature boilers (1.38). Log wood 1.74 is uncertain (delta-q table attribution unclear).
- Point values for losses are picked inside the published ranges; heat credits are not tracked (DHW values are net).
- Auxiliary electricity (0.4 kWh/(m²a) pump, +0.3 DHW circulation, 0.5 fuel generators, balancing -25 % pump energy and -0.5 kWh/(m²a) emission) are assumptions.
- Fans: 0.45 Wh/m³ (Passivhaus Institut) at 1.0 m³/(h m²) for 8760 h; exhaust air half.
- Heat-pump model is Carnot with a quality grade calibrated at an assumed 45 °C reference flow temperature; source temperatures 2/5/10 °C and 5 K approach are assumptions. Water-water reuses the brine quality grade.
- Heat pump auxiliaries (source pump, fan) are assumed inside the SPF.
- Solar thermal with electric instantaneous heaters is ignored; solar pump energy is ignored.
- Fernwärme uses a fixed CHP default; certificates of the supplier are not modelled.

## Proposed ADR

2026-12: `packages/heating` is a pure TS package consuming `@hf/model` types. It computes plant expenditure with the tabulated DIN V 4701-10 expenditure factors and a Carnot-based heat-pump SPF calibrated on Fraunhofer ISE field data, instead of a full DIN V 18599-5 calculation. Reason: the full norm is licence-bound and its tables are not freely available; the simplified approach reproduces trends (age, return temperature, flow temperature, circulation) with cited ranges. Results are estimates for orientation.

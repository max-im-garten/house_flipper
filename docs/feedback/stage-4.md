# Stage 4: human feedback

## Test request (2026-12-19)

Start: `conda activate house_flipper && pnpm install && pnpm dev`, then open http://localhost:5173 in Chrome. Results are estimates for orientation, not a GEG certificate or an energy advisor's calculation.

Files from stage 3 open as before. They are migrated to schema v4 and get the default heating (gas condensing boiler, radiators 55/45 °C, window ventilation) and no postcode.

**A. Demo house**

1. Click "Demo-Haus laden", then the tab "Energie" at the top of the right panel.
   - Expected: no yellow warning box. Location 14467 (Potsdam, TRY 4), construction year 1995. Heating demand about 17 000 kWh/a (≈ 113 kWh/m²), gas about 22 000 kWh/a, costs about 2 700 €/a, efficiency class E (≈ 145 kWh/(m²·a)), H′T ≈ 0,57 W/(m²K), building heat load ≈ 8,6 kW.
   - The room table lists 7 rooms. The hallway (15 °C) shows a small negative value with a footnote: its warmer neighbours heat it.
2. Open "Heizung und Warmwasser" and choose "Wärmepumpe Luft/Wasser". Set flow 35 °C and return 28 °C, and tick "Hydraulisch abgeglichen".
   - Expected: final energy is now electricity only, about 6 000 kWh/a (roughly a quarter of the gas value). A seasonal performance factor (Jahresarbeitszahl) of about 3,9 appears. Primary energy and CO₂ drop, and the class improves from E to A. Ctrl+Z undoes each change.
3. Change the postcode to your own.
   - Expected: the climate line names a nearby town and its TRY region. Heating demand changes (e.g. 83022 → München: about 19 300 instead of 17 300 kWh/a). The heat load follows the town's design outdoor temperature, which is not always lower in colder regions (München −11,3 °C, Potsdam −12,3 °C per DIN/TS 12831-1). The class stays the same, because it always uses the reference climate.
4. Press `V`, click the bathroom in the attic, and set "Solltemperatur" to 22.
   - Expected: the panel switches to "Auswahl" for the room. Back in "Energie", the bathroom row shows 22 °C and a smaller heat load.

**B. Your house: compare with your bills**

5. Model your house (or continue the stage-3 model): all storeys, exterior walls, windows with a product or U-value, constructions for walls, roof or top ceiling, and the floor. The yellow box lists anything still missing; it should be gone.
6. In "Energie", enter your postcode, construction year, ventilation (and n50 if you have a blower-door test), your heating system and, under "Energiepreise", your prices from the bill.
7. Compare "Endenergie" (and "Energiekosten") with your real consumption over the last 2–3 years. Gas bills often state m³; kWh = m³ × Brennwert × Zustandszahl from the bill (roughly × 10). Oil: litres × 10 kWh.
   - Report: computed kWh/a, your billed kWh/a per year, number of occupants, your usual room temperatures, and anything special (unheated rooms, wood stove, long absences, hot water separate).
   - Expected: within about 20 %. Typical real-world gaps: existing houses often use less than computed ("prebound effect", rooms kept cooler), very efficient houses more.
8. Report anything in the energy tab that is unclear, missing or obviously wrong (labels, units, help texts), and whether the heat load per room looks plausible compared with your radiators.

## Results

_Pending._

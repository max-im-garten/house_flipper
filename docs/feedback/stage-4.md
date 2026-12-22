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

### 2026-12-22

- User approved closing stage 4 ("finish phase 4") after reviewing HF 4b and the UX pass (stage 4.5). The **bill comparison (steps 5–8) is deferred**: it stays an open item in `docs/STATUS.md`, together with the ubakus.de comparison from stage 3.

## HF 4b: reference line, room tool, Bauteile tab (2026-12-19)

Restart `pnpm dev` first, then open http://localhost:5173 and load the demo house.

1. Exterior walls now grow outward: the drawn line is the inner face. The ground floor is 10 × 8 m inside. _Expected:_ the room areas look right as inner areas; a drawn 10 × 8 room shows 80,00 m² (intended change).
2. Select an exterior wall and add a layer to its construction. _Expected:_ the wall thickness updates by itself (no button), and the rooms don't shrink.
3. Select an interior wall. _Expected:_ it shows "Seite A: room · Seite B: room"; "Seiten tauschen" swaps them.
4. Press **R** (Raum), type `4,5 x 3,2` in the left panel, and click into empty space. _Expected:_ a preview follows the mouse; after the click there is a room with 14,40 m², already selected so you can name it; Ctrl+Z removes it in one step.
5. Open the **Bauteile** tab and click "Vergleich merken". Tick "Außenwände" on the ground floor, choose "+ Neue Konstruktion als Kopie", and add 14 cm EPS. _Expected:_ the walls are orange in 2D and 3D, and the summary shows green deltas (≈ −12 % final energy, class E → D).
6. In 2D with **V**, Shift-click two walls (also works in 3D). _Expected:_ both are selected in the list; Esc clears the selection.
7. Tick "Fenster" and enter U = 0,8. _Expected:_ all window rows show 0,80, and the summary improves.

8. Open the **Konstruktionen** tab. _Expected:_ all constructions grouped by kind, each with its number of elements and measures and its U-value. A click opens the layers; "Kopie anlegen" creates a copy and opens it straight away; "Als Standard" and "Löschen" work, and Ctrl+Z undoes them. In Maßnahmen, "Im Tab „Konstruktionen“ öffnen" jumps there.
9. **Heatmap:** use the "Heatmap" picker at the bottom left of the 3D view (top right in 2D only). Try U-Wert, Wärmeverlust, Oberflächentemperatur, Tauwasser and Raumheizlast. _Expected:_ the exterior walls, windows, roof and floor are coloured, interior walls are light grey, and rooms are coloured for Raumheizlast. In 3D, hovering an element shows its value in the legend. Darker always means worse. Check that the colours are plausible (e.g. windows darker than walls for U).
10. **Measures in the model:** click the name of a measure. _Expected:_ the top bar switches to "Mit Maßnahmen"; the plan and 3D show the thicker walls, and the measure's elements are highlighted (with the heatmap on: an orange outline in 2D, and the heatmap shows the new U-values). "Bestand" switches back.

Report: anything that looks wrong or is confusing, especially the list labels (direction · length) and the copy workflow.

Results: _pending_

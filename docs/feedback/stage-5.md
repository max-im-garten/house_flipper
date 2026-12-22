# Stage 5: transient simulation, human feedback

## Test request (2026-12-22)

Start:

```
conda activate house_flipper
git switch stage/5-simulation
pnpm install && pnpm dev
```

Open http://localhost:5173 in Chrome (about 1366 × 768 or your normal window). Click "Demo-Haus laden" in the top bar first.

**A. Heat emitters per room ("Heizflächen")**

1. View "2D", tool "Auswahl" (V). Click "Wohnen/Essen" and scroll the right panel down to "Heizflächen".
   - _Expected:_ four "Plattenheizkörper" rows (Typ 22, 600 mm, 120/120/120/100 cm), each with "Leistung jetzt: … W".
   - _Expected:_ "Deckung der Heizlast: ausreichend (116 %)" in green.
2. Click "+ Heizkörper", then set the new row to Typ 33, 900 mm, 140 cm.
   - _Expected:_ the row's output and the coverage go up. Ctrl+Z (outside a field) undoes each change.
3. Click "Entfernen" on that row.
   - _Expected:_ a message "Heizfläche entfernt · Rückgängig"; "Rückgängig" brings the row back (select the room again).
4. Click "Bad" (Dachgeschoss).
   - _Expected:_ a 900 mm radiator plus "Handtuchheizkörper" (sonstige, 800 W at 75/65/20).
5. Open "Energie". Look at the status lines and open "Heizlast".
   - _Expected:_ a line "✓ Heizflächen decken alle Räume bei 55/45 °C"; the room table has a column "Deckung" with percentages.
6. Click the "Heizung" status line and set Vorlauf 45, Rücklauf 35.
   - _Expected:_ the "Heizflächen" line turns amber: "… zu knapp, 0 ohne Heizfläche bei 45/35 °C"; in the room table the short rooms show their percentage in amber. Set 55/45 back (or Ctrl+Z).

**B. Your own radiators** (the main point of this step)

7. In your own project, enter the radiators of each room (type, height, length; towel radiators and convectors as "Sonstige" with the data-sheet output at 75/65/20 and n ≈ 1.3; underfloor heating with its design output).
   - Compare "Leistung jetzt" at your real flow/return temperatures with the data sheet or the installer's sizing, if you have them.
   - Then try your intended heat-pump temperatures (e.g. 45/35 or 35/28): which rooms become "zu knapp"? Does that match what you expected or were told?
   - **The radiator catalogue values are typical values, not checked against a data sheet** (no manufacturer site was reachable). If you have a Kermi / Buderus / Purmo table, send a few values (type, height, W per metre at 75/65/20, exponent n) and they will replace the estimates.

**C. Simulation ("Verlauf" tab)**

8. Open the "Verlauf" tab (Analyse row). Keep "Kältewelle", click "Berechnen".
   - _Expected:_ "Berechne…" appears briefly, then a chart, a time slider, a room table and "Temperatur im Bauteil".
   - _Expected:_ the UI stays smooth while it computes (try moving the 3D view right after clicking).
9. Move the slider.
   - _Expected:_ the time ("Tag 4, 5 Uhr"), the table values and the vertical line in the chart follow. Hovering the chart shows a readout; clicking it sets the time.
10. Tick "Heizung nachts aus (22–6 Uhr)" and click "Berechnen" again.
    - _Expected:_ saw-tooth curves: rooms cool down at night and heat up again in the morning.
    - **Plausibility:** at −12 °C the demo living room drops from about 20 °C to about 13 °C by 6 o'clock, attic rooms further (bedroom about 8 °C). Does that seem plausible for a 1995 house, or too fast? (In real houses, 3–6 K over a winter night with the heating off is common; the model may cool too quickly — tell us what you see in your own house.)
11. Click a room in the table, then pick different elements under "Temperatur im Bauteil".
    - _Expected:_ a profile from "innen" to "außen", a light-blue band (range over the run), and a dashed dew-point line. Is it understandable?
12. Choose "Ein Jahr (Klima am Standort)" and click "Berechnen".
    - _Expected:_ it takes about a second; the chart spans Jan–Dec. North-facing rooms should be a little cooler in spring and autumn than south-facing ones (solar gains).
13. Set Vorlauf 45 / Rücklauf 35 in the Verlauf tab (only for the simulation) and run "Kältewelle" again.
    - _Expected:_ rooms with too-small radiators stay below their setpoint (amber values in the table).
14. Close the panel's "Verlauf" tab, switch the plan heatmap (top right of the plan) to "Raumtemperatur (Verlauf)".
    - _Expected:_ the rooms are coloured (colder = darker blue) and the legend has its own time slider.
15. Change something in the model (e.g. a wall) and go back to "Verlauf".
    - _Expected:_ an amber note "Das Modell wurde seit der Berechnung geändert."

**D. Overall** (a few words each)

16. Is the visualisation understandable? What is missing or confusing?
17. Is the behaviour plausible (cooling speed, which rooms get cold first, morning recovery)?
18. Does the UI stay smooth while the simulation runs?

Report back: the step numbers that didn't match, screenshots if something looks off, your answers to 7, 10 and 16–18, and any radiator data-sheet values you can share.

## Results

### 2026-12-22

- User: "looks good for now" after trying the Verlauf tab. HF gate **passed**. The user: "we will tweak the numbers of the sim when it proves useful". Deferred: cooling-speed plausibility (step 10), the radiator catalogue values (step 7, all still unverified) and the detailed answers to 16–18.

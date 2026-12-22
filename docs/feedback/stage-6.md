# Stage 6: energy advisor, human feedback

## Test request (2026-12-22)

Start:

```
conda activate house_flipper
git switch stage/6-advisor
pnpm install && pnpm dev
```

Open http://localhost:5173 in Chrome. Click "Demo-Haus laden" in the top bar first. If old measures from an earlier test are still in the project, load the demo again.

**A. Ecological materials in the picker**

1. Open "Konstruktionen", open any construction and click "+ Schicht".
   - _Expected:_ the material search has a checkbox "Nur Naturbaustoffe (nachwachsend oder Lehm)".
2. Tick it and type "Lehm", then "Hanf", then "Holzfaser".
   - _Expected:_ only bio-based materials, each with a green "Naturbaustoff" badge. Real products appear, such as ClayTec Lehmbauplatte, Thermo Hanf Combi Jute, GUTEX Thermowall, STEICOtherm and climacell.
   - Close the picker without adding (Esc).

**B. "Beratung" tab**

3. Click the tab "Beratung" (group "Analyse").
   - _Expected:_ a "Sanierungsfahrplan" box (empty for now), a checkbox "Ökologische Varianten zuerst", then four recommendations: "Außenwand dämmen", "Fenster tauschen", "Hydraulischer Abgleich", "Wärmepumpe einbauen". A disclaimer is at the bottom.
4. Read "Außenwand dämmen".
   - _Expected:_ a facts line "U heute 0,61 … zulässig 0,24 · Förderziel 0,20 · 159 m²".
   - _Expected:_ five variants. Each shows its build-up (product names), the insulation thickness and U after, savings (kWh/€/CO₂ per year), cost range with subsidy and payback, and manufacturing CO₂.
   - _Expected:_ the variants are sorted by yearly saving, "WDVS mit Steinwolle" first. The interior wood-fibre insulation is last and says the funding target is not reached.
5. Tick "Ökologische Varianten zuerst".
   - _Expected:_ wood fibre, hemp and the interior insulation move to the top.
   - _Expected:_ wood fibre shows "… kg CO₂ ausgestoßen · … kg CO₂ im Material gespeichert" plus a note that a generic ÖKOBAUDAT dataset is used. The hemp ETICS says "Keine Kostendaten" and "Ohne EPD-Daten".
6. Read "Wärmepumpe einbauen".
   - _Expected:_ the rooms that are too small at 45/35 °C are listed, plus a note about the electricity price. Both variants show "Energiekosten … €/a höher" with less CO₂, because the household electricity price is used (see question 4 below).

**C. Adopt and roadmap**

7. On "WDVS mit Holzfaser" (or the variant you would choose), click "Als Maßnahme übernehmen".
   - _Expected:_ a message "Maßnahme „Außenwand dämmen: …" angelegt · Rückgängig". The button now reads "Als Maßnahme übernommen". The roadmap box lists step 1 with the class after it.
8. Also adopt a window variant and "Hydraulischer Abgleich".
   - _Expected:_ three steps. Each step's saving is counted after the earlier steps.
9. Open "Maßnahmen".
   - _Expected:_ the three measures with the comparison Bestand → Mit Maßnahmen. The wall measure's construction is the sized build-up; "Konstruktion bearbeiten" shows its layers.
10. Back in "Beratung", click "Fahrplan anzeigen / als PDF drucken".
    - _Expected:_ a full-page "Sanierungsfahrplan": a table Bestand + 3 steps (class, final energy, costs, CO₂, saving, investment, subsidy), totals, notes and sources.
11. Click "Drucken / als PDF speichern" and save as PDF.
    - _Expected:_ one clean A4 page without buttons. "Zurück zum Modell" returns to the editor.

**D. Your own house (the main question of this stage)**

12. Load your own house (or model it), set postcode, heating and construction year in "Energie", then open "Beratung".

Please report back:

1. Steps 1–11: any step whose result differed from "Expected" (step number + what you saw).
2. For your own house: are the recommendations sensible and understandable? Is anything missing or plainly wrong?
3. Ecological variants: are the products and build-ups ones you would trust and can buy? Which products or build-ups are missing (e.g. straw, sheep wool on the wall, lime-hemp plaster, wood-fibre interior boards from other makers)?
4. Heat pump costs: should the advisor assume a heat-pump electricity tariff (≈ 27–30 ct/kWh) by default, or keep the household price you set?
5. If you have a real energy advisor's report (iSFP), how do the figures compare?
6. Costs: do the cost ranges and paybacks look plausible to you?

## Results

_(to be filled in after the test)_

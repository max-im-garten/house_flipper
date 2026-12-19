# Stage 3: human feedback

## Test request (2026-12-19)

Start: `conda activate house_flipper && pnpm install && pnpm dev`, then open http://localhost:5173 in Chrome. Results are estimates, not a GEG certificate.

Open project files from stage 2 load as before. They are migrated to schema v3 and start without constructions.

**A. Demo house with constructions**

1. Click "Demo-Haus laden". Nothing selected, ground floor active: the right panel shows "Fußboden dieses Geschosses" with a construction ("Bodenplatte/Kellerdecke").
   - Expected: U-value about 0,575 W/m²K. Glaser says it is not needed (ground contact).
2. Click "Dachgeschoss". Scroll to the roof's "Aufbau".
   - Expected: gypsum board, pro clima DB+, 18 cm Glaswolle 035 marked inhomogeneous (12 % softwood rafters), wood-fibre board. U ≈ 0,178 W/m²K, about 3 % deviation between upper and lower limit, "Kein Tauwasser im Bauteil". The cross-section shows the layers in pale colours with the winter temperature as a line from red (warm, inside) to blue (cold, outside) and the dew point as a dashed teal line below it. Hovering over a layer boundary shows both values. The switch "Glaser-Diagramm" shows the same check as the classic diagram over s_d (saturation pressure and vapour pressure).
3. Back on the ground floor, press `V` and click an exterior wall away from the windows.
   - Expected: "Standard für Außenwand: Außenwand", 3 layers (plaster, 33,5 cm Hochlochziegel W 700, light render), U ≈ 0,610 W/m²K, no condensation, no thickness hint (36,5 cm both).
4. Click a window.
   - Expected: window product "Kunststofffenster, zweifach Waermeschutzverglasung, Baujahr ab 2002 (Uw 1,50)" and U-value 1,50. Enter 0,9 as the manual U-value: the U-value shows 0,90.

**B. Layer editor**

5. On the exterior wall, click "Als eigene Konstruktion kopieren", then "+ Schicht", search "EPS 035", pick it, set 14 cm.
   - Expected: only this wall changes (the selector shows the copy). U drops to about 0,18. The hint offers to set the wall thickness to 50,5 cm, and "Wanddicke übernehmen" thickens the wall in 2D and 3D.
6. Reorder layers with ↑/↓, remove one with ✕, then press Ctrl+Z a few times.
   - Expected: U updates immediately, and each change is one undo step.
7. In "+ Schicht", try the filters: category "Dämmstoff", λ at most "0,025", origin "Produkt".
   - Expected: only matching products, e.g. BauderPIR FA.
8. Click "Eigenes Produkt anlegen", enter a product from a real data sheet (name, λ, μ, source), and save.
   - Expected: it becomes the layer's material. It appears under "Eigenes Produkt" in the storey panel (nothing selected), survives a page reload, and can be exported to a file and imported again.

2b. Try a case with condensation: on the exterior wall, add a layer "Bitumen" (it goes to the outside).

- Expected: the dew-point line rises until it touches the temperature line; red dots and "Tauwasser" mark where. Undo with Ctrl+Z.

**C. Your house: compare with ubakus.de or a data sheet**

9. Enter your real exterior wall, roof (or top ceiling) and ground floor. Can you find the products? Which ones are missing?
10. Enter the same 2–3 constructions at https://www.ubakus.de/u-wert-rechner/ (same λ values, same order inside → outside). Alternatively use a manufacturer's data sheet that states a U-value for a given build-up.
    - Report for each: our U-value, ubakus U-value, and the difference in %. Expected: within about 2 % for homogeneous layers. Rafters and ventilated layers may differ more because ubakus treats them in its own way.
    - Report our Glaser result next to ubakus' "Tauwasser" result (condensate amount, dries out yes/no).
11. Optional: the demo roof and wall from steps 2–3 in ubakus (λ: Gipsplatte 0,25, Glaswolle 0,036, Holz 0,13, Holzfaserplatte 0,042; Gipsputz 0,43, Hochlochziegel W 0,24, Leichtputz 0,38).

**Report back:** pass or fail for each step, the U-value comparisons from step 10 (with the construction), products you were missing, and anything that felt clumsy. The right panel can be widened by dragging its left edge; say if the layer editor still needs more room.

## Results

### 2026-12-19

- User: "tests look good!" — HF gate **passed**, no issues reported. The ubakus.de comparison numbers (step 10) were not reported; they will be collected with the Stage 4 bill comparison.

# Stage 1: human feedback

## Test request (2026-12-18)

Start: `conda activate house_flipper && pnpm dev`, open http://localhost:5173 (Chrome and Firefox).

**A. Drawing**

1. The "Wand" tool is active. Click once in the plan, move the mouse to the right, type `10` and press Enter. Move up, type `8`, Enter. Move left, type `10`, Enter. Click the start corner.
   - Expected: a closed outline, one room labelled about 73,56 m².
2. Choose "Innenwand" and draw a wall across the house (click on the bottom wall, then on the top wall).
   - Expected: two rooms, and the areas add up to slightly less than before (wall thickness).
3. Try snapping: corners (green dot), walls (blue), alignment with other corners (pink dashed line), 15° angles (orange). Try lengths like `3,5`, `250cm`, `4200mm`.

**B. Editing** 4. Press `V` (Auswahl). Click a wall and change its thickness or type in the right panel. 5. Drag a corner. Do the room areas update afterwards? 6. Click a room, give it a name and a use. 7. Ctrl+Z / Ctrl+Y (or the buttons): does undo/redo behave as expected? 8. Select a wall and press Entf (Delete).

**C. Navigation and storeys** 9. Zoom with the mouse wheel or touchpad pinch, and pan with the two-finger touchpad gesture, middle mouse button or Space+drag. Try "Grundriss einpassen". 10. Click "+ Geschoss" and draw something there. Switch between storeys.

**D. Saving** 11. Reload the page: is everything still there (autosave)? 12. Click "Speichern", then reload, draw something else, and "Öffnen" the saved file.

**E. Your real house** 13. Draw your own ground floor from your plans. - Is drawing intuitive? What's annoying or missing? - Compare 2–3 room areas with your plans. Note: the app shows the net area between the wall surfaces, without plaster.

**Report back:** pass or fail for each step, and especially what felt clumsy in E.

## Results

### 2026-12-18, first round (partial)

- Snapping to horizontal while drawing an interior wall: **good**.
- **Issue:** approaching the other wall to connect to, there was no snapping any more.
  - Cause 1: the wall snap used the nearest point on the wall, so the horizontal direction was lost.
  - Cause 2: the wall snap only triggered near the wall's centre line, not over its drawn thickness.
  - **Fixed:** the end point is now where the angle-snapped ray meets the wall, and the whole wall thickness counts as a target (tests in `snapping.test.ts`).

- **Wish:** on an upper storey, show the storey below as a shaded background.
  - **Done:** the walls of the storey below are drawn in light grey and can't be clicked.
  - The cursor snaps to the corners below (teal dot) and aligns with them. Snapping to a corner below doesn't end the wall chain.
  - "Grundriss einpassen" fits to the storey below while the current storey is empty.
- **Wish:** an option to copy the exterior walls when adding a storey.
  - **Done:** "+ Geschoss" offers "Mit Außenwänden von unten" or "Leer".
  - Exterior walls split by interior walls below are merged back into single walls. Room names aren't copied.

### 2026-12-18, close

- User: "looks good". Drawing, snapping, the storey underlay and copying exterior walls were tested and accepted.
- Not reported explicitly: comparing areas with the real floor plan (E.13) and the file save/open round trip (D.12). Both remain open as feedback for stage 2. D.12 and autosave are covered by automated tests.

**HF gate stage 1: passed.**

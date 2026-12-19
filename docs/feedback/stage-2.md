# Stage 2: human feedback

## Test request (2026-12-18)

Start: `conda activate house_flipper && pnpm dev`, open http://localhost:5173 (Chrome and Firefox). If your old plan from stage 1 is still in the autosave, that's fine: the demo replaces it and Ctrl+Z brings it back.

**A. Demo house**

1. Click "Demo-Haus laden" (top right).
   - Expected: on the left, the ground-floor plan with 4 named rooms and windows/doors; on the right, the house in 3D with a red gable roof. Both views are framed.
2. Orbit (left drag), zoom (wheel/pinch) and pan (right drag) in 3D.
   - Expected: smooth on this laptop. Report if it stutters, and in which browser.
3. Switch the 3D scope: "Bis aktuelles Geschoss" with the ground floor active, then "Schnitt".
   - Expected: the roof and upper floor disappear and you look into the rooms; "Schnitt" cuts the walls at 1,3 m so the windows show as gaps.
4. Click "Dachgeschoss" in the storey list.
   - Expected: the attic plan (Schlafen, Kind, Bad). In 3D the gable walls follow the roof slope; the knee wall is 1 m high.
5. Press Ctrl+Z.
   - Expected: the previous project returns.

**B. Windows and doors**

6. Load the demo again. Press `F` (Fenster) and hover over a wall: a preview follows the mouse. Click to place a window. Press `T` (Tür) and place a door.
   - Expected: they appear in 2D and immediately in 3D.
7. Press `V`, click a window, change width, height and sill in the right panel. Drag it along the wall.
   - Expected: 3D updates; a window that would overlap another or stick out of the wall is refused.
8. Click a window or a wall in the 3D view.
   - Expected: it's highlighted (orange) and the right panel shows it.

**C. Roof**

9. On the attic, change the roof in the right panel: pitch, eaves height, overhang, ridge direction, then try "Walmdach", "Pultdach" and "Flachdach".
   - Expected: the roof and the walls below it follow each change.

**D. Your house**

10. Open your stage-1 plan (or redraw it), add your windows, doors and storeys, and put a roof on the top storey.
    - Does it look like your house? What's missing or wrong?
    - Is selecting and editing in 3D intuitive?

**Report back:** pass or fail for each step, the browser you used, and anything that looked wrong or felt clumsy.

## Results

### 2026-12-19

- User: "tests look good!" — HF gate **passed**, no issues reported.

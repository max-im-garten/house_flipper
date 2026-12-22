# Stage 4.5: UX pass, human feedback

## Test request (2026-12-21)

This is the UX pass on its own branch. Stage 4 testing on `stage/4-energy` is not affected.

Start:

```
conda activate house_flipper
git switch ux/review-pass
pnpm install && pnpm dev
```

Open http://localhost:5173 in Chrome. If you can, use a window of about 1366 × 768, or your laptop's normal browser window.

Use a **private window** for step 1. A normal window restores your last project from autosave, so you would not see the empty start.

**A. First steps**

1. Open the app in a private window.
   - _Expected:_ the plan shows a card "Neues Haus anlegen" with three choices:
     - "Außenwände zeichnen"
     - "Raum mit Innenmaß anlegen"
     - "Demo-Haus laden"
   - _Expected:_ the card disappears as soon as you start drawing.
2. Click the project name "Mein Haus" in the top bar, type a new name and press Enter.
   - _Expected:_ the name is kept.
   - _Expected:_ Ctrl+Z restores "Mein Haus".
3. Click "Demo-Haus laden" in the top bar.
   - _Expected:_ a dark message appears at the bottom: "Demo-Haus geladen · Rückgängig".
   - _Expected:_ "Rückgängig" brings back the previous project.
   - _Expected:_ the message disappears by itself after a few seconds.

**B. Layout**

4. Check the top of the window.
   - _Expected:_ there is only one top bar, holding the name, undo/redo, the files and the view buttons.
5. Collapse the side panels: « in the left panel and » in the right panel. Then reload the page.
   - _Expected:_ the plan gets the freed width.
   - _Expected:_ a thin strip with the panel's name stays, and clicking it reopens the panel.
   - _Expected:_ after the reload, the panels stay as you left them.
6. Look at the tabs on the right.
   - _Expected:_ they come in two rows:
     - "Modell": Auswahl, Konstruktionen
     - "Analyse": Energie, Bauteile, Maßnahmen
   - _Expected:_ you can reach them with the keyboard. Tab moves into the tab row, ← → move between tabs, and Tab again moves into the content.

**C. Energy tab**

7. Open "Energie" with the demo house loaded.
   - _Expected:_ four status lines come first, each with a mark:
     - ✓ Grundriss … beheizt
     - ✓ U-Werte alle Hüllflächen erfasst
     - ✓ Standort Potsdam
     - · Heizung Gas-Brennwertkessel
   - _Expected:_ below them, a card shows the efficiency class, Endenergie, Kosten and Heizlast.
   - _Expected:_ "Jahresverbrauch", "Gebäudekennwerte" and "Räume" are collapsed.
8. Click the "Heizung" status line.
   - _Expected:_ the heating section opens and scrolls into view, with the cursor in the generator field.
9. Delete the postcode.
   - _Expected:_ the "Standort" line turns amber and reads "Postleitzahl fehlt oder unbekannt – Klima geschätzt".
   - _Expected:_ after clicking outside the field, Ctrl+Z brings the postcode back. Inside a text field, Ctrl+Z is the field's own undo.

**D. Selection and editing on the plan** (view "2D", tool "Auswahl" with V)

10. Click a wall.
    - _Expected:_ a chip "Wand gewählt" appears at the top centre of the plan.
    - _Expected:_ clicking the chip text opens the "Auswahl" tab.
    - _Expected:_ × in the chip clears the selection, and so does Esc.
11. Shift-click two walls.
    - _Expected:_ the chip reads "2 Bauteile gewählt", and the "Bauteile" tab shows them.
12. Click a door, then "⇆ Anschlag wechseln" and "⇅ Aufschlagseite wechseln" in the right panel.
    - _Expected:_ the door symbol moves its hinge to the other side, then opens to the other side of the wall.
    - _Expected:_ Ctrl+Z undoes each step.
13. Click a window, then press Shift+→ (or ↑/↓ on a wall that runs vertically).
    - _Expected:_ the window moves 10 cm along its wall, and "Position" changes.
    - _Expected:_ without Shift it moves 1 cm.
14. Click the grid outside the house, then press Tab several times.
    - _Expected:_ the selection goes from room to room, then through the walls, then the windows and doors.
    - _Expected:_ after the last one, Tab leaves the plan.
15. Select a wall and press Entf.
    - _Expected:_ the message reads "Wand gelöscht · Rückgängig", and "Rückgängig" restores the wall.
16. Select nothing on the ground floor.
    - _Expected:_ the hint under the figures reads "Klicke eine Wand, ein Fenster oder einen Raum an…".
    - Add an empty storey with "+ Geschoss" → "Leer".
    - _Expected:_ the hint now says to choose the "Wand" tool.

**E. Measures view**

17. In "Maßnahmen", plan a measure for a few walls, then switch "Bestand | Mit Maßnahmen" in the top bar to "Mit Maßnahmen".
    - _Expected:_ a green badge "Zeigt: Mit Maßnahmen" sits on the plan and in the 3D view.

**F. Overall** (please answer in a few words)

18. Without any help, is the order "draw → constructions → location/heating → results → measures" clear?
19. Is anything harder to find than on `stage/4-energy`? Is anything too small or too faint to read?
20. Do the tool icons in the left panel help, or are they noise?

Report back: the step numbers that didn't match, screenshots if something looks off, and your answers to 18–20.

## Results

### 2026-12-22

- User: "everything looks good to me!" HF gate **passed**, no issues reported. Questions 18–20 were not answered in detail.

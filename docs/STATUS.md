# Status

**Current stage:** 2, 3D view + openings (in HF review; stage 1 done, tagged `v0.1.0`)
**Last updated:** 2026-12-18

## Done (stage 2, branch `stage/2-3d`)

- Model schema v2: windows and doors on walls (position along the centre line, width, height, sill), roof per storey (flat/shed/gable/hip, pitch, ridge direction, eaves height, overhang). Openings follow wall splits and are rejected if they don't fit or overlap.
- 2D: window (F) and door (T) tools with hover preview, plan symbols (glass line, door swing), drag along the wall, opening inspector, Entf deletes.
- 3D: walls with mitred corners and real holes, glass and door panes, floor and ceiling slabs, roofs with walls cut to the roof underside (gable walls). Render on demand. Views 2D / 2D | 3D / 3D. Scopes: whole house, up to the active storey, section at 1,3 m. Click in 3D selects a wall or opening and switches the storey. Camera frames the house on load, on "Haus einpassen" and when it grows.
- "Demo-Haus laden": ground floor 10 × 8 m (Wohnen/Essen, Küche, Flur, WC, 13 openings) plus attic with a 40° gable roof (Schlafen, Kind, Bad). One undo step.
- Tests: 161 unit tests, 10 Playwright E2E (incl. window in 2D → pane in the 3D scene, demo house load + undo).

## Open / next

- [ ] Stage 2 HF gate: see `docs/feedback/stage-2.md`. After it passes, merge to `main` and tag `v0.2.0`.
- [ ] Still open from stage 1 HF: compare room areas with the real floor plan; file save/open round trip.
- Stage 3: materials DB + layer constructions + U-values. Seed data is ready on branch `agent/materials-seed` (132 materials, 46 products, 23 windows, 42 sources). Gaps: c missing for many masonry/plaster rows, no VIP/laminate/PE foil data, some ISO 10456 values only from search excerpts (marked), μ sometimes a range string ("5/10"). Idea: default U-values by building age from Bundesanzeiger Tabelle 2.

## Known issues

- Door swing direction depends on the direction the wall was drawn in; there's no flip option yet.
- Roofs cover the bounding rectangle of the largest footprint; L-shaped plans get one big roof.
- Room areas under sloped roofs are full net areas (no Wohnflächen reduction for low ceiling height yet).
- The storey inspector always shows the "draw walls" hint, even when walls exist.
- Moving a corner onto a wall doesn't split that wall (only addWall does). Walls can overlap after dragging.
- Room detection: no polygon clipping, so very short, thick walls at acute angles can give wrong net areas.
- The web bundle is > 500 kB (three.js); code-split the 3D view later.
- CI warns that actions/checkout, setup-node and pnpm/action-setup v4 run on deprecated Node 20.

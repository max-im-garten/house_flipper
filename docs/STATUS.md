# Status

**Current stage:** 2, 3D view + openings (stage 1 done, tagged `v0.1.0`)
**Last updated:** 2026-12-18

## Done (stage 1)

- Stage 1 HF additions: wall-end snapping keeps the direction, storey-below underlay with snapping, new storey with the exterior walls from below

- Model: corners/walls/storeys/room metadata, wall ops (snap, T-junction and crossing splits, move/merge corners), snapshot undo/redo
- Geometry: room detection (planar faces), net areas by wall-thickness offset, holes, label points
- Persistence: `.hfp` JSON with validation and migrations; save/open (FS Access API or download fallback); IndexedDB autosave and restore on startup
- 2D editor: wall tool (click chain, typed lengths in m/cm/mm, snapping to corners, walls, alignment, 15° angles and grid), select tool (select wall/room, drag corners), inspector (wall type/thickness, room name/use/areas), storeys, pan/zoom, shortcuts
- Tests: 80 unit tests, 4 Playwright E2E (10 × 8 m house → 73,56 m² net, naming + undo, autosave restore)

## Open / next

- Material seed data is ready on branch `agent/materials-seed` (132 materials, 46 products, 23 windows, 42 sources; DIN 4108-4, the Bundesanzeiger 2026 window table and manufacturer data sheets). Merge it in stage 3. Gaps: specific heat c is missing for many masonry/plaster rows, there's no VIP/laminate/PE foil data, some ISO 10456 values come only from search excerpts (marked), and μ is sometimes a range string ("5/10"). Idea: default U-values by building age from Bundesanzeiger Tabelle 2 for unknown existing constructions.
- [ ] Stage 2: 3D view of walls and slabs, windows and doors as openings, simple roof, storey visibility, section plane, 2D↔3D selection sync
- [ ] Still open from stage 1 HF: compare room areas with the real floor plan; file save/open round trip

## Known issues

- The web bundle is > 500 kB (three.js is still bundled, though the 3D view returns in stage 2).
- Room detection: no polygon clipping, so very short, thick walls at acute angles can give wrong net areas.
- Moving a corner onto a wall doesn't split that wall (only addWall does). Walls can overlap after dragging.
- CI warns that actions/checkout, setup-node and pnpm/action-setup v4 run on deprecated Node 20.

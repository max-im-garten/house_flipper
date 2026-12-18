# Stage 0: human feedback

## Test request (2026-12-18)

**Browser**

1. In `~/Git/house_flipper`: `conda activate house_flipper && pnpm dev`
2. Open http://localhost:5173 in Firefox and in Chrome/Chromium.
   - Expected: header "House Flipper" with a disclaimer, an orange box on a grid below it.
3. Drag with the left mouse button (rotate), scroll (zoom), drag with the right mouse button (pan).
   - Expected: smooth, no stutter.

**Desktop** (only after `webkit2gtk-4.1` is installed)

4. `pnpm tauri dev` (the first build takes a few minutes)
   - Expected: a native window titled "House Flipper" with the same content.

**Report back:** pass or fail for each step, browser versions, and anything odd (stutter, black screen, console errors).

## Results (2026-12-18)

- Steps 1–3 (browser): **pass** (user: "looks good!").
- Step 4 (desktop): **deferred**. Browser-only for now, so the Tauri window wasn't tested and `webkit2gtk-4.1` isn't installed. Revisit if the desktop app becomes necessary.

**HF gate stage 0: passed.**

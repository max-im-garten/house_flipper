import { describe, expect, it } from 'vitest';
import { fitViewport, toScreen, toWorld, zoomAt } from './viewport';

describe('viewport', () => {
  const v = { scale_px_m: 50, offsetX_px: 100, offsetY_px: 400 };

  it('round-trips world ↔ screen with y flipped', () => {
    const s = toScreen(v, { x: 2, y: 3 });
    expect(s).toEqual({ x: 200, y: 250 });
    expect(toWorld(v, s)).toEqual({ x: 2, y: 3 });
  });

  it('keeps the point under the cursor fixed when zooming', () => {
    const cursor = { x: 300, y: 200 };
    const before = toWorld(v, cursor);
    const after = toWorld(zoomAt(v, cursor, 1.5), cursor);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('fits a rectangle centred on screen', () => {
    const f = fitViewport({ x: 0, y: 0 }, { x: 10, y: 8 }, 800, 600);
    const centre = toScreen(f, { x: 5, y: 4 });
    expect(centre.x).toBeCloseTo(400);
    expect(centre.y).toBeCloseTo(300);
  });
});

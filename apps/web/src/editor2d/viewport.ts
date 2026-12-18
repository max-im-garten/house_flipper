import type { Vec2 } from '@hf/model';

/**
 * Maps plan coordinates (metres, y = north/up) to screen pixels (y down).
 * screen = (world × scale + offset), with y flipped.
 */
export interface Viewport {
  readonly scale_px_m: number;
  readonly offsetX_px: number;
  readonly offsetY_px: number;
}

export const MIN_SCALE_PX_M = 5;
export const MAX_SCALE_PX_M = 1000;

export const toScreen = (v: Viewport, p: Vec2): Vec2 => ({
  x: p.x * v.scale_px_m + v.offsetX_px,
  y: -p.y * v.scale_px_m + v.offsetY_px,
});

export const toWorld = (v: Viewport, p: Vec2): Vec2 => ({
  x: (p.x - v.offsetX_px) / v.scale_px_m,
  y: -(p.y - v.offsetY_px) / v.scale_px_m,
});

/** Zooms by `factor` keeping the world point under `screenPoint` fixed. */
export function zoomAt(v: Viewport, screenPoint: Vec2, factor: number): Viewport {
  const scale_px_m = Math.min(MAX_SCALE_PX_M, Math.max(MIN_SCALE_PX_M, v.scale_px_m * factor));
  const world = toWorld(v, screenPoint);
  return {
    scale_px_m,
    offsetX_px: screenPoint.x - world.x * scale_px_m,
    offsetY_px: screenPoint.y + world.y * scale_px_m,
  };
}

export const panBy = (v: Viewport, dx_px: number, dy_px: number): Viewport => ({
  ...v,
  offsetX_px: v.offsetX_px + dx_px,
  offsetY_px: v.offsetY_px + dy_px,
});

/** A viewport showing the world rectangle [min, max] centred in a screen of the given size. */
export function fitViewport(
  min: Vec2,
  max: Vec2,
  width_px: number,
  height_px: number,
  margin_px = 60,
): Viewport {
  const w = Math.max(max.x - min.x, 1);
  const h = Math.max(max.y - min.y, 1);
  const scale_px_m = Math.min(
    MAX_SCALE_PX_M,
    Math.max(
      MIN_SCALE_PX_M,
      Math.min((width_px - 2 * margin_px) / w, (height_px - 2 * margin_px) / h),
    ),
  );
  const cx = (min.x + max.x) / 2;
  const cy = (min.y + max.y) / 2;
  return {
    scale_px_m,
    offsetX_px: width_px / 2 - cx * scale_px_m,
    offsetY_px: height_px / 2 + cy * scale_px_m,
  };
}

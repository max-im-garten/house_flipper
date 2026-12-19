/** Default width of the right-hand panel [px] (Tailwind w-96). */
export const DEFAULT_PANEL_WIDTH_PX = 384;
export const MIN_PANEL_WIDTH_PX = 320;
/** The plan/3D area keeps at least this much room. */
export const MIN_MAIN_AREA_PX = 360;
/** Arrow-key step when resizing with the keyboard [px]. */
export const PANEL_KEY_STEP_PX = 32;

const STORAGE_KEY = 'house-flipper:panel-width';

/** Keeps the panel between its minimum and what leaves the main area usable. */
export function clampPanelWidth(width_px: number, viewport_px: number): number {
  const max = Math.max(MIN_PANEL_WIDTH_PX, viewport_px - MIN_MAIN_AREA_PX);
  return Math.round(Math.min(max, Math.max(MIN_PANEL_WIDTH_PX, width_px)));
}

/** New width while dragging the handle on the panel's left edge: moving left widens it. */
export function draggedWidth(startWidth_px: number, startX_px: number, x_px: number): number {
  return startWidth_px + (startX_px - x_px);
}

export function loadPanelWidth(storage: Pick<Storage, 'getItem'>): number {
  const stored = Number(storage.getItem(STORAGE_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : DEFAULT_PANEL_WIDTH_PX;
}

export function savePanelWidth(storage: Pick<Storage, 'setItem'>, width_px: number): void {
  storage.setItem(STORAGE_KEY, String(width_px));
}

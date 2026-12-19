import { describe, expect, it } from 'vitest';
import {
  clampPanelWidth,
  DEFAULT_PANEL_WIDTH_PX,
  draggedWidth,
  loadPanelWidth,
  MIN_MAIN_AREA_PX,
  MIN_PANEL_WIDTH_PX,
  savePanelWidth,
} from './panelWidth';

describe('panel width', () => {
  it('clamps between the minimum and what leaves the main area usable', () => {
    expect(clampPanelWidth(100, 1600)).toBe(MIN_PANEL_WIDTH_PX);
    expect(clampPanelWidth(700, 1600)).toBe(700);
    expect(clampPanelWidth(1500, 1600)).toBe(1600 - MIN_MAIN_AREA_PX);
    expect(clampPanelWidth(500, 500)).toBe(MIN_PANEL_WIDTH_PX);
  });

  it('widens when the handle moves left', () => {
    expect(draggedWidth(400, 1000, 900)).toBe(500);
    expect(draggedWidth(400, 1000, 1050)).toBe(350);
  });

  it('round-trips through storage and falls back to the default', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    expect(loadPanelWidth(storage)).toBe(DEFAULT_PANEL_WIDTH_PX);
    savePanelWidth(storage, 640);
    expect(loadPanelWidth(storage)).toBe(640);
    data.set('house-flipper:panel-width', 'garbage');
    expect(loadPanelWidth(storage)).toBe(DEFAULT_PANEL_WIDTH_PX);
  });
});

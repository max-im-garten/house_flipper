import { create } from 'zustand';
import type { OverlayMetric } from '../overlay/metricScales';

/** Session-only tool and view options that are not part of the model (no undo, not saved). */
interface UiState {
  /** Room tool: clear inner size as typed, e.g. "4,5 x 3,2". */
  readonly roomSizeText: string;
  readonly setRoomSizeText: (text: string) => void;
  /** Heatmap overlay of the 2D and 3D views. */
  readonly overlayMetric: OverlayMetric;
  readonly setOverlayMetric: (metric: OverlayMetric) => void;
  /** Element key under the pointer in 3D, for the overlay legend's value readout. */
  readonly hoveredElement: string | null;
  readonly setHoveredElement: (key: string | null) => void;
  /** Construction expanded in the "Konstruktionen" tab. */
  readonly openConstructionId: string | null;
  readonly setOpenConstruction: (id: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  roomSizeText: '4 x 3',
  setRoomSizeText: (roomSizeText) => set({ roomSizeText }),
  overlayMetric: 'none',
  setOverlayMetric: (overlayMetric) => set({ overlayMetric, hoveredElement: null }),
  hoveredElement: null,
  setHoveredElement: (hoveredElement) => set({ hoveredElement }),
  openConstructionId: null,
  setOpenConstruction: (openConstructionId) => set({ openConstructionId }),
}));

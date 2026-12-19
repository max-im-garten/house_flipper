import { create } from 'zustand';
import type { EnergySummary } from './energySummary';

/** The pinned energy summary ("Vergleich merken"); session only, outside undo. */
interface BaselineState {
  readonly baseline: EnergySummary | null;
  readonly setBaseline: (s: EnergySummary | null) => void;
}

export const useBaselineStore = create<BaselineState>()((set) => ({
  baseline: null,
  setBaseline: (baseline) => set({ baseline }),
}));

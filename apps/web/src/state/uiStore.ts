import { create } from 'zustand';

/** Session-only tool and view options that are not part of the model (no undo, not saved). */
interface UiState {
  /** Room tool: clear inner size as typed, e.g. "4,5 x 3,2". */
  readonly roomSizeText: string;
  readonly setRoomSizeText: (text: string) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  roomSizeText: '4 x 3',
  setRoomSizeText: (roomSizeText) => set({ roomSizeText }),
}));

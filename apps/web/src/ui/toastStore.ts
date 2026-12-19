import { create } from 'zustand';
import { i18n } from '../i18n/setup';
import { useProjectStore } from '../state/projectStore';

export interface ToastAction {
  readonly label: string;
  readonly run: () => void;
}

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly action: ToastAction | undefined;
  readonly tone: 'info' | 'error';
}

interface ToastState {
  readonly toasts: readonly Toast[];
  readonly show: (
    message: string,
    options?: { action?: ToastAction; tone?: Toast['tone'] },
  ) => void;
  readonly dismiss: (id: number) => void;
}

/** At most this many toasts at once; older ones drop out. */
const MAX_TOASTS = 3;
let nextId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  show: (message, options = {}) =>
    set((s) => ({
      toasts: [
        ...s.toasts,
        { id: nextId++, message, action: options.action, tone: options.tone ?? 'info' },
      ].slice(-MAX_TOASTS),
    })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** A message about a model change, with "Rückgängig" (the change is one undo step). */
export function notifyUndoable(message: string): void {
  useToastStore.getState().show(message, {
    action: { label: i18n.t('edit.undo'), run: () => useProjectStore.getState().undo() },
  });
}

export const notify = (message: string, tone: Toast['tone'] = 'info'): void =>
  useToastStore.getState().show(message, { tone });

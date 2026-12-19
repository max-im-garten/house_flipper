import { useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';

/** Opens the "Konstruktionen" tab with one construction expanded. */
export function showConstruction(id: string): void {
  useUiStore.getState().setOpenConstruction(id);
  useProjectStore.getState().setPanelTab('constructions');
}

import { removeOpening, removeRoomMeta, removeWall, type Vec2 } from '@hf/model';
import { useEffect, useRef } from 'react';
import { i18n } from '../i18n/setup';
import { useProjectStore } from '../state/projectStore';
import { notifyUndoable } from '../ui/toastStore';
import { wallCancel, wallConfirmTyped, wallType } from './wallTool';

const isTextInput = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function deleteSelection(): void {
  const { selection, applyToStorey, select } = useProjectStore.getState();
  if (selection?.kind === 'wall') applyToStorey((s) => removeWall(s, selection.id));
  else if (selection?.kind === 'opening') applyToStorey((s) => removeOpening(s, selection.id));
  else if (selection?.kind === 'room' && selection.metaId) {
    const id = selection.metaId;
    applyToStorey((s) => removeRoomMeta(s, id));
  } else return;
  select(null);
  notifyUndoable(i18n.t(`deleted.${selection.kind}`));
}

/**
 * Editor keyboard handling: length typing and Enter/Esc while drawing, Delete for the selection,
 * Space held for panning. Returns a ref that is true while Space is held.
 */
export function useEditorKeys(cursorRef: React.RefObject<Vec2 | null>) {
  const spaceDown = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInput(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') {
        spaceDown.current = true;
        e.preventDefault();
      } else if (e.key === 'Enter') wallConfirmTyped(cursorRef.current);
      else if (e.key === 'Escape') {
        if (!wallCancel()) useProjectStore.getState().select(null);
      } else if (wallType(e.key)) e.preventDefault();
      else if (e.key === 'Delete' || e.key === 'Backspace') deleteSelection();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') spaceDown.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [cursorRef]);
  return spaceDown;
}

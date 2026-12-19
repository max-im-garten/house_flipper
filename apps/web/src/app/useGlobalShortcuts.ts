import { useEffect } from 'react';
import { useProjectStore } from '../state/projectStore';

const isTextInput = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** App-wide shortcuts: undo/redo and tool switching. */
export function useGlobalShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInput(e.target)) return;
      const s = useProjectStore.getState();
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        s.redo();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && s.drawing.from === null) {
        if (key === 'v') s.setTool('select');
        if (key === 'w') s.setTool('wall');
        if (key === 'r') s.setTool('room');
        if (key === 'f') s.setTool('window');
        if (key === 't') s.setTool('door');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

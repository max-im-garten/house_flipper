import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  clampPanelWidth,
  DEFAULT_PANEL_WIDTH_PX,
  draggedWidth,
  loadPanelWidth,
  PANEL_KEY_STEP_PX,
  savePanelWidth,
} from './panelWidth';

const viewportWidth = () => window.innerWidth;

/**
 * Width of a panel on the right edge that the user resizes with a handle on its left edge
 * (drag, arrow keys, double-click to reset). The width is remembered in localStorage.
 */
export function useResizablePanel() {
  const [width, setWidth] = useState(() =>
    clampPanelWidth(loadPanelWidth(localStorage), viewportWidth()),
  );
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);

  const apply = useCallback((next: number) => {
    const clamped = clampPanelWidth(next, viewportWidth());
    setWidth(clamped);
    savePanelWidth(localStorage, clamped);
  }, []);

  useEffect(() => {
    const onResize = () => setWidth((w) => clampPanelWidth(w, viewportWidth()));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleProps = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { startX: e.clientX, startWidth: width };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (d) apply(draggedWidth(d.startWidth, d.startX, e.clientX));
    },
    onPointerUp: () => {
      drag.current = null;
    },
    onDoubleClick: () => apply(DEFAULT_PANEL_WIDTH_PX),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowLeft') apply(width + PANEL_KEY_STEP_PX);
      else if (e.key === 'ArrowRight') apply(width - PANEL_KEY_STEP_PX);
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
  return { width, handleProps };
}

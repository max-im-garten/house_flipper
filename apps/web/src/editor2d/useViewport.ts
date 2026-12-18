import type { Storey, Vec2 } from '@hf/model';
import { useCallback, useRef, useState, type RefObject } from 'react';
import { fitViewport, panBy, zoomAt, type Viewport } from './viewport';

const INITIAL: Viewport = { scale_px_m: 40, offsetX_px: 80, offsetY_px: 500 };

/** Heuristic: a mouse wheel scrolls in coarse integer steps, a touchpad in fine or 2D deltas. */
const isMouseWheel = (e: WheelEvent): boolean =>
  e.deltaMode !== 0 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50);

export interface ViewportControls {
  readonly viewport: Viewport;
  readonly onWheel: (e: WheelEvent) => void;
  readonly startPan: (screen: Vec2) => void;
  readonly movePan: (screen: Vec2) => boolean;
  readonly endPan: () => void;
  readonly fitTo: (storey: Storey) => void;
}

/** Zoom (mouse wheel, pinch, Ctrl+wheel) and pan (touchpad scroll, middle/space drag) state. */
export function useViewport(svgRef: RefObject<SVGSVGElement | null>): ViewportControls {
  const [viewport, setViewport] = useState<Viewport>(INITIAL);
  const panFrom = useRef<Vec2 | null>(null);

  const onWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cursor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (e.ctrlKey || isMouseWheel(e)) {
        setViewport((v) => zoomAt(v, cursor, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
      } else {
        setViewport((v) => panBy(v, -e.deltaX, -e.deltaY));
      }
    },
    [svgRef],
  );

  const startPan = useCallback((screen: Vec2) => {
    panFrom.current = screen;
  }, []);

  const movePan = useCallback((screen: Vec2) => {
    const from = panFrom.current;
    if (!from) return false;
    setViewport((v) => panBy(v, screen.x - from.x, screen.y - from.y));
    panFrom.current = screen;
    return true;
  }, []);

  const endPan = useCallback(() => {
    panFrom.current = null;
  }, []);

  const fitTo = useCallback(
    (storey: Storey) => {
      const rect = svgRef.current?.getBoundingClientRect();
      const corners = Object.values(storey.corners);
      if (!rect || corners.length === 0) return;
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      const min = { x: Math.min(...xs), y: Math.min(...ys) };
      const max = { x: Math.max(...xs), y: Math.max(...ys) };
      setViewport(fitViewport(min, max, rect.width, rect.height));
    },
    [svgRef],
  );

  return { viewport, onWheel, startPan, movePan, endPan, fitTo };
}

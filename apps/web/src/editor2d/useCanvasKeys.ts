import type { DetectedRoom } from '@hf/geometry';
import type { Storey } from '@hf/model';
import { useEffect } from 'react';
import { useProjectStore } from '../state/projectStore';
import {
  ARROW_DIRECTIONS,
  NUDGE_M,
  NUDGE_SHIFT_M,
  nextTarget,
  nudgeSelection,
  tabTargets,
} from './canvasKeys';

/**
 * Keyboard path on the focused plan: Tab / Shift+Tab step through rooms, walls and openings
 * (and leave the plan past the last one); arrow keys nudge the selection by 1 cm, 10 cm with
 * Shift. Bound to the canvas element, so arrows elsewhere (tabs, fields) keep their meaning.
 */
export function useCanvasKeys(
  svgRef: React.RefObject<SVGSVGElement | null>,
  storey: Storey | undefined,
  rooms: readonly DetectedRoom[],
): void {
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !storey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { selection, select, applyToStorey } = useProjectStore.getState();
      if (e.key === 'Tab') {
        const next = nextTarget(tabTargets(storey, rooms), selection, e.shiftKey);
        if (!next) return; // let focus leave the plan
        e.preventDefault();
        select(next);
        return;
      }
      const d = ARROW_DIRECTIONS[e.key];
      if (!d) return;
      e.preventDefault();
      const step_m = e.shiftKey ? NUDGE_SHIFT_M : NUDGE_M;
      if (nudgeSelection(storey, selection, d, step_m))
        applyToStorey((s) => nudgeSelection(s, selection, d, step_m) ?? s);
    };
    svg.addEventListener('keydown', onKeyDown);
    return () => svg.removeEventListener('keydown', onKeyDown);
  }, [svgRef, storey, rooms]);
}

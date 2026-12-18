import {
  moveCorner,
  updateOpening,
  type CornerId,
  type OpeningId,
  type Storey,
  type Vec2,
} from '@hf/model';
import { useRef, useState } from 'react';
import { useProjectStore } from '../state/projectStore';
import { centerOnWall } from './openingTool';
import type { SnapResult } from './snapping';

type Drag =
  | { readonly kind: 'corner'; readonly id: CornerId; readonly point: Vec2 }
  | { readonly kind: 'opening'; readonly id: OpeningId; readonly center_m: number };

/** The storey as shown while dragging (preview, not yet committed). */
function applyDrag(storey: Storey, drag: Drag | null): Storey {
  if (!drag) return storey;
  if (drag.kind === 'corner') return moveCorner(storey, drag.id, drag.point);
  return updateOpening(storey, drag.id, { center_m: drag.center_m });
}

/**
 * Dragging corners (with snapping) and openings (along their wall) in the select tool.
 * The drag is previewed via `shownStorey` and committed as one undo step on release.
 */
export function useDrag(storey: Storey, snapAt: (world: Vec2, ignore?: CornerId) => SnapResult) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const moved = useRef(false);

  /** Starts a drag if the target is a corner handle or an opening. Returns false otherwise. */
  const start = (target: Element, world: Vec2): boolean => {
    const cornerId = target.getAttribute('data-corner-id') as CornerId | null;
    const openingId = target.getAttribute('data-opening-id') as OpeningId | null;
    const opening = openingId ? storey.openings[openingId] : undefined;
    moved.current = false;
    if (cornerId) setDrag({ kind: 'corner', id: cornerId, point: world });
    else if (opening) {
      useProjectStore.getState().select({ kind: 'opening', id: opening.id });
      setDrag({ kind: 'opening', id: opening.id, center_m: opening.center_m });
    } else return false;
    return true;
  };

  /** Updates the drag; returns the snap result for corner drags (to show the snap marker). */
  const move = (world: Vec2): SnapResult | null => {
    if (!drag) return null;
    moved.current = true;
    if (drag.kind === 'corner') {
      const snap = snapAt(world, drag.id);
      setDrag({ ...drag, point: snap.point });
      return snap;
    }
    const opening = storey.openings[drag.id];
    const center = opening && centerOnWall(storey, opening.wallId, world);
    if (center !== undefined) setDrag({ ...drag, center_m: center });
    return null;
  };

  const end = () => {
    if (drag && moved.current) {
      const d = drag;
      useProjectStore.getState().applyToStorey((s) => applyDrag(s, d));
    }
    setDrag(null);
  };

  return { active: drag !== null, start, move, end, shownStorey: applyDrag(storey, drag) };
}

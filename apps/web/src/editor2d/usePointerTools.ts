import type { DetectedRoom } from '@hf/geometry';
import { moveCorner, type CornerId, type Storey, type Vec2, type WallId } from '@hf/model';
import { useRef, useState } from 'react';
import { useProjectStore } from '../state/projectStore';
import { snapPoint, type SnapResult } from './snapping';
import type { ViewportControls } from './useViewport';
import { toWorld } from './viewport';
import { wallCancel, wallClick } from './wallTool';

const SNAP_RADIUS_PX = 10;
const snapGrid_m = (scale_px_m: number) =>
  scale_px_m >= 60 ? 0.05 : scale_px_m >= 20 ? 0.1 : 0.25;

interface Args {
  readonly storey: Storey;
  /** Storey below the active one: its corners are snap targets. */
  readonly underlay: Storey | undefined;
  readonly rooms: readonly DetectedRoom[];
  readonly vp: ViewportControls;
  readonly spaceDown: React.RefObject<boolean>;
  readonly cursorRef: React.RefObject<Vec2 | null>;
}

const localPoint = (e: React.PointerEvent<SVGSVGElement>): Vec2 => {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Select-tool click: selects the wall or room under the pointer (via data attributes), or nothing. */
function selectTarget(target: Element, rooms: readonly DetectedRoom[]): void {
  const { select } = useProjectStore.getState();
  const wallId = target.getAttribute('data-wall-id') as WallId | null;
  const roomKey = target.getAttribute('data-room-key');
  if (wallId) select({ kind: 'wall', id: wallId });
  else if (roomKey)
    select({ kind: 'room', key: roomKey, metaId: rooms.find((r) => r.key === roomKey)?.metaId });
  else select(null);
}

/** Pointer handling for the 2D editor: pan, wall drawing, selection and corner dragging. */
export function usePointerTools({ storey, underlay, rooms, vp, spaceDown, cursorRef }: Args) {
  const [cursor, setCursor] = useState<SnapResult | null>(null);
  const [drag, setDrag] = useState<{ id: CornerId; point: Vec2 } | null>(null);
  const dragMoved = useRef(false);

  const snapAt = (screen: Vec2, ignoreCornerId?: CornerId): SnapResult =>
    snapPoint(storey, toWorld(vp.viewport, screen), {
      tolerance_m: SNAP_RADIUS_PX / vp.viewport.scale_px_m,
      grid_m: snapGrid_m(vp.viewport.scale_px_m),
      from: useProjectStore.getState().drawing.from ?? undefined,
      ignoreCornerId,
      underlay,
    });

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const screen = localPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || spaceDown.current) return vp.startPan(screen);
    if (e.button === 2) return void wallCancel();
    if (e.button !== 0) return;
    if (useProjectStore.getState().tool === 'wall') return wallClick(snapAt(screen));
    const target = e.target as Element;
    const cornerId = target.getAttribute('data-corner-id') as CornerId | null;
    if (!cornerId) return selectTarget(target, rooms);
    dragMoved.current = false;
    setDrag({ id: cornerId, point: toWorld(vp.viewport, screen) });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const screen = localPoint(e);
    if (vp.movePan(screen)) return;
    const tool = useProjectStore.getState().tool;
    if (drag) {
      const snap = snapAt(screen, drag.id);
      dragMoved.current = true;
      setDrag({ id: drag.id, point: snap.point });
      setCursor(snap);
    } else setCursor(tool === 'wall' ? snapAt(screen) : null);
    cursorRef.current = tool === 'wall' ? snapAt(screen).point : null;
  };

  const onPointerUp = () => {
    vp.endPan();
    if (drag && dragMoved.current) {
      const { id, point } = drag;
      useProjectStore.getState().applyToStorey((s) => moveCorner(s, id, point));
    }
    if (drag) setCursor(null);
    setDrag(null);
  };

  const shownStorey = drag ? moveCorner(storey, drag.id, drag.point) : storey;
  return {
    cursor,
    shownStorey,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerLeave: () => setCursor(null),
  };
}

import type { DetectedRoom } from '@hf/geometry';
import type { CornerId, OpeningId, Storey, StoreyId, Vec2, WallId } from '@hf/model';
import { useState } from 'react';
import { useProjectStore } from '../state/projectStore';
import { placeOpening, wallTargetAt, type WallTarget } from './openingTool';
import { snapPoint, type SnapResult } from './snapping';
import { useDrag } from './useDrag';
import type { ViewportControls } from './useViewport';
import { toWorld } from './viewport';
import { placeRoom } from './roomTool';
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

/** Select-tool click: selects the wall or room under the pointer, or nothing. */
function selectTarget(target: Element, rooms: readonly DetectedRoom[]): void {
  const { select } = useProjectStore.getState();
  const wallId = target.getAttribute('data-wall-id') as WallId | null;
  const roomKey = target.getAttribute('data-room-key');
  if (wallId) select({ kind: 'wall', id: wallId });
  else if (roomKey)
    select({ kind: 'room', key: roomKey, metaId: rooms.find((r) => r.key === roomKey)?.metaId });
  else select(null);
}

/** Shift-click: adds the wall or opening under the pointer to the element multi-selection. */
function toggleTarget(target: Element, storeyId: StoreyId): boolean {
  const { toggleElement } = useProjectStore.getState();
  const wallId = target.getAttribute('data-wall-id') as WallId | null;
  const openingId = target.getAttribute('data-opening-id') as OpeningId | null;
  if (wallId) toggleElement({ type: 'wall', storeyId, wallId });
  else if (openingId) toggleElement({ type: 'opening', storeyId, openingId });
  else return false;
  return true;
}

/** Select tool: Shift toggles the multi-selection, else drag a handle or select one element. */
function selectToolDown(
  target: Element,
  shift: boolean,
  storey: Storey,
  rooms: readonly DetectedRoom[],
  startDrag: () => boolean,
): void {
  if (shift && toggleTarget(target, storey.id)) return;
  if (!startDrag()) selectTarget(target, rooms);
}

const placeOpeningAt = (tool: 'window' | 'door', target: WallTarget | undefined): void => {
  if (target) placeOpening(tool, target);
};

const isOpeningTool = (tool: string): tool is 'window' | 'door' =>
  tool === 'window' || tool === 'door';

/** Pointer handling for the 2D editor: pan, wall drawing, placing openings, selection, dragging. */
export function usePointerTools({ storey, underlay, rooms, vp, spaceDown, cursorRef }: Args) {
  const [cursor, setCursor] = useState<SnapResult | null>(null);
  const [hover, setHover] = useState<WallTarget | null>(null);
  const tolerance_m = SNAP_RADIUS_PX / vp.viewport.scale_px_m;
  const snapAt = (world: Vec2, ignoreCornerId?: CornerId): SnapResult =>
    snapPoint(storey, world, {
      tolerance_m,
      grid_m: snapGrid_m(vp.viewport.scale_px_m),
      from: useProjectStore.getState().drawing.from ?? undefined,
      ignoreCornerId,
      underlay,
    });
  const drag = useDrag(storey, snapAt);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const screen = localPoint(e);
    const world = toWorld(vp.viewport, screen);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || spaceDown.current) return vp.startPan(screen);
    if (e.button === 2) return void wallCancel();
    if (e.button !== 0) return;
    const tool = useProjectStore.getState().tool;
    if (tool === 'wall') return wallClick(snapAt(world));
    if (tool === 'room') return placeRoom(snapAt(world).point);
    if (isOpeningTool(tool)) return placeOpeningAt(tool, wallTargetAt(storey, world, tolerance_m));
    const target = e.target as Element;
    selectToolDown(target, e.shiftKey, storey, rooms, () => drag.start(target, world));
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const screen = localPoint(e);
    if (vp.movePan(screen)) return;
    const world = toWorld(vp.viewport, screen);
    if (drag.active) return setCursor(drag.move(world));
    const tool = useProjectStore.getState().tool;
    const snap = tool === 'wall' || tool === 'room' ? snapAt(world) : null;
    setCursor(snap);
    setHover(isOpeningTool(tool) ? (wallTargetAt(storey, world, tolerance_m) ?? null) : null);
    cursorRef.current = snap?.point ?? null;
  };

  const onPointerUp = () => {
    vp.endPan();
    if (drag.active) setCursor(null);
    drag.end();
  };

  const onPointerLeave = () => {
    setCursor(null);
    setHover(null);
  };

  return {
    cursor,
    hover,
    shownStorey: drag.shownStorey,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerLeave,
  };
}

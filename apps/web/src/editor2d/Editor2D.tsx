import type { Vec2 } from '@hf/model';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useDisplayedStorey } from '../state/displayedProject';
import { selectStoreyBelow, useProjectStore } from '../state/projectStore';
import { CornerLayer } from './layers/CornerLayer';
import { DrawingLayer } from './layers/DrawingLayer';
import { GridLayer } from './layers/GridLayer';
import { OpeningLayer } from './layers/OpeningLayer';
import { RoomLayer } from './layers/RoomLayer';
import { RoomPreview } from './layers/RoomPreview';
import { UnderlayLayer } from './layers/UnderlayLayer';
import { WallLayer } from './layers/WallLayer';
import { useHighlight } from '../state/useHighlight';
import { NEUTRAL } from '../overlay/metricScales';
import { useOverlay } from '../overlay/useOverlay';
import { OverlayControl } from '../overlay/OverlayControl';
import { EmptyState } from '../app/EmptyState';
import { PlanViewBadge } from '../app/PlanViewBadge';
import { SelectionChip } from '../app/SelectionChip';
import { useCanvasKeys } from './useCanvasKeys';
import { useEditorKeys } from './useEditorKeys';
import { useFitOnLoad } from './useFitOnLoad';
import { useElementSize } from './useElementSize';
import { usePointerTools } from './usePointerTools';
import { useRoomPreview } from './roomTool';
import { useRooms } from './useRooms';
import { useViewport } from './useViewport';

/** The 2D floor-plan editor for the active storey. */
export function Editor2D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const cursorRef = useRef<Vec2 | null>(null);
  const { width, height } = useElementSize(containerRef);
  const storey = useDisplayedStorey(useProjectStore((s) => s.activeStoreyId));
  const underlay = useDisplayedStorey(useProjectStore((s) => selectStoreyBelow(s)?.id));
  const { tool, wallKind, selection, drawing } = useProjectStore(
    useShallow((s) => ({
      tool: s.tool,
      wallKind: s.wallKind,
      selection: s.selection,
      drawing: s.drawing,
    })),
  );
  const vp = useViewport(svgRef);
  const spaceDown = useEditorKeys(cursorRef);
  const rooms = useRooms(storey);
  useCanvasKeys(svgRef, storey, rooms);
  useFitOnLoad(vp.fitTo);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.addEventListener('wheel', vp.onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', vp.onWheel);
  }, [vp.onWheel]);

  if (!storey) return null;
  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-white"
      data-testid="editor2d"
    >
      <EditorCanvas
        {...{
          svgRef,
          width,
          height,
          storey,
          underlay,
          rooms,
          vp,
          spaceDown,
          cursorRef,
          tool,
          wallKind,
          selection,
          drawing,
        }}
      />
      <EditorOverlay
        hintKey={`hint.${tool}${drawing.from ? 'Drawing' : ''}`}
        onFit={() =>
          vp.fitTo(Object.keys(storey.corners).length > 0 || !underlay ? storey : underlay)
        }
      />
    </div>
  );
}

/** Floating parts of the plan: start card, view badge, selection chip, heatmap (2D only), hint, fit button. */
function EditorOverlay({
  hintKey,
  onFit,
}: {
  readonly hintKey: string;
  readonly onFit: () => void;
}) {
  const { t } = useTranslation();
  const viewMode = useProjectStore((s) => s.viewMode);
  return (
    <>
      {viewMode === '2d' && <OverlayControl position="top-2 right-2" />}
      <PlanViewBadge position="top-2 left-2" />
      <EmptyState />
      <SelectionChip position="top-2 left-1/2 -translate-x-1/2" />
      <div
        id="editor-keys-help"
        className="pointer-events-none absolute bottom-2 left-2 rounded bg-white/80 px-2 py-1 text-xs text-slate-600"
      >
        {t(hintKey)}
      </div>
      <button
        type="button"
        onClick={onFit}
        className="absolute right-2 bottom-2 rounded border border-slate-300 bg-white px-2 py-1 text-xs hover:bg-slate-50"
      >
        {t('editor.fit')}
      </button>
    </>
  );
}

const pointerHandlers = (p: ReturnType<typeof usePointerTools>) => ({
  onPointerDown: p.onPointerDown,
  onPointerMove: p.onPointerMove,
  onPointerUp: p.onPointerUp,
  onPointerLeave: p.onPointerLeave,
  onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
});

type CanvasProps = Parameters<typeof usePointerTools>[0] & {
  readonly svgRef: React.RefObject<SVGSVGElement | null>;
  readonly width: number;
  readonly height: number;
  readonly tool: ReturnType<typeof useProjectStore.getState>['tool'];
  readonly wallKind: ReturnType<typeof useProjectStore.getState>['wallKind'];
  readonly selection: ReturnType<typeof useProjectStore.getState>['selection'];
  readonly drawing: ReturnType<typeof useProjectStore.getState>['drawing'];
};

/** The plan is one keyboard-focusable widget; the hint line explains its keys. */
const CANVAS_A11Y = {
  role: 'application',
  tabIndex: 0,
  'aria-describedby': 'editor-keys-help',
} as const;

function EditorCanvas(props: CanvasProps) {
  const { svgRef, width, height, underlay, rooms, vp, tool, wallKind, selection, drawing } = props;
  const { t } = useTranslation();
  const pointer = usePointerTools(props);
  const roomPreview = useRoomPreview(pointer.cursor?.point ?? null);
  const storey = pointer.shownStorey;
  const highlight = useHighlight(storey.id);
  const overlay = useOverlay();
  const on = overlay.metric !== 'none';
  return (
    <svg
      ref={svgRef}
      {...CANVAS_A11Y}
      aria-label={t('editor.canvasLabel')}
      width={width}
      height={height}
      className={tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}
      {...pointerHandlers(pointer)}
    >
      <GridLayer viewport={vp.viewport} width={width} height={height} />
      {underlay && <UnderlayLayer storey={underlay} viewport={vp.viewport} />}
      <RoomLayer
        storey={storey}
        rooms={rooms}
        viewport={vp.viewport}
        selectedKey={selection?.kind === 'room' ? selection.key : undefined}
        fillOf={on ? (key) => overlay.roomColours.get(`${storey.id}:${key}`) : undefined}
      />
      <WallLayer
        storey={storey}
        viewport={vp.viewport}
        selectedIds={highlight.ids}
        fillOf={
          on ? (id) => overlay.elementColours.get(`${storey.id}:wall:${id}`) ?? NEUTRAL : undefined
        }
        interactive={tool === 'select'}
      />
      <OpeningLayer
        storey={storey}
        viewport={vp.viewport}
        selectedIds={highlight.ids}
        preview={
          pointer.hover && (tool === 'window' || tool === 'door')
            ? { kind: tool, target: pointer.hover }
            : null
        }
      />
      {tool === 'select' && <CornerLayer storey={storey} viewport={vp.viewport} />}
      {roomPreview && <RoomPreview viewport={vp.viewport} plan={roomPreview} />}
      <DrawingLayer
        viewport={vp.viewport}
        cursor={pointer.cursor}
        from={drawing.from}
        typed={drawing.typed}
        wallKind={wallKind}
      />
    </svg>
  );
}

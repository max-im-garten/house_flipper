import { detectRooms, pointInPolygon } from '@hf/geometry';
import { findStorey, updateStorey, type Vec2 } from '@hf/model';
import { useMemo } from 'react';
import { selectActiveStorey, selectProject, useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';
import { addRoom, parseRoomSize, planRoom, type RoomPlan } from './roomGeometry';

/** Room tool click: adds the room with its lower-left inner corner at `p` and selects it. */
export function placeRoom(p: Vec2): void {
  const s = useProjectStore.getState();
  const size = parseRoomSize(useUiStore.getState().roomSizeText);
  if (!size) return;
  let centre: Vec2 | undefined;
  s.apply((project) =>
    updateStorey(project, s.activeStoreyId, (storey) => {
      const added = addRoom(project, storey, p, size, s.wallKind);
      const [a, , c] = added.plan.inner;
      if (a && c) centre = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
      return added.storey;
    }),
  );
  const storey = findStorey(useProjectStore.getState().history.present, s.activeStoreyId);
  const room =
    storey && centre && detectRooms(storey).find((r) => centre && pointInPolygon(centre, r.inner));
  if (room) s.select({ kind: 'room', key: room.key, metaId: room.metaId });
}

/** Preview of the room the tool would add at the snapped pointer, or null. */
export function useRoomPreview(at: Vec2 | null): RoomPlan | null {
  const tool = useProjectStore((s) => s.tool);
  const text = useUiStore((s) => s.roomSizeText);
  const kind = useProjectStore((s) => s.wallKind);
  const project = useProjectStore(selectProject);
  const storey = useProjectStore(selectActiveStorey);
  return useMemo(() => {
    const size = parseRoomSize(text);
    if (tool !== 'room' || !at || !size || !storey) return null;
    return planRoom(project, storey, at, size, kind);
  }, [tool, at, text, kind, project, storey]);
}

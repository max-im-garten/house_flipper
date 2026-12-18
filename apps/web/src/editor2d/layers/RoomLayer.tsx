import type { DetectedRoom } from '@hf/geometry';
import type { Storey, Vec2 } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { formatArea } from '../lengthInput';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  readonly storey: Storey;
  readonly rooms: readonly DetectedRoom[];
  readonly viewport: Viewport;
  readonly selectedKey: string | undefined;
}

/** Room floors (net polygon with holes) plus name and net area labels. Polygons carry data-room-key. */
export function RoomLayer({ storey, rooms, viewport, selectedKey }: Props) {
  const { t } = useTranslation();
  const path = (pts: readonly Vec2[]) =>
    pts
      .map((p, i) => {
        const s = toScreen(viewport, p);
        return `${i === 0 ? 'M' : 'L'}${s.x},${s.y}`;
      })
      .join(' ') + ' Z';
  return (
    <g>
      {rooms.map((room) => {
        const meta = room.metaId ? storey.rooms[room.metaId] : undefined;
        const label = toScreen(viewport, room.labelPoint);
        const selected = room.key === selectedKey;
        return (
          <g key={room.key}>
            <path
              d={[room.inner, ...room.holes].map(path).join(' ')}
              fillRule="evenodd"
              data-room-key={room.key}
              data-testid="room"
              className={selected ? 'fill-sky-200' : 'fill-amber-50 hover:fill-sky-50'}
            />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              className="pointer-events-none select-none fill-slate-700 text-xs"
            >
              <tspan x={label.x} className="font-semibold">
                {meta ? meta.name : t('room.unnamed')}
              </tspan>
              <tspan x={label.x} dy="1.2em" data-testid="room-area">
                {formatArea(room.netArea_m2)}
              </tspan>
            </text>
          </g>
        );
      })}
    </g>
  );
}

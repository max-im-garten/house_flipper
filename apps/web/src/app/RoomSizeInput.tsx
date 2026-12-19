import { useTranslation } from 'react-i18next';
import { parseRoomSize } from '../editor2d/roomGeometry';
import { useUiStore } from '../state/uiStore';

/** Room tool: clear inner width × depth, e.g. "4,5 x 3,2". */
export function RoomSizeInput() {
  const { t } = useTranslation();
  const text = useUiStore((s) => s.roomSizeText);
  const setText = useUiStore((s) => s.setRoomSizeText);
  const valid = parseRoomSize(text) !== undefined;
  return (
    <label className="mt-1 ml-2 block border-l-2 border-slate-300 pl-1">
      <span className="block text-xs text-slate-500">{t('tool.roomSize')}</span>
      <input
        className={`w-full rounded border px-1.5 py-0.5 text-sm ${valid ? 'border-slate-300' : 'border-red-400'}`}
        value={text}
        data-testid="room-size"
        aria-invalid={!valid}
        onChange={(e) => setText(e.target.value)}
      />
    </label>
  );
}

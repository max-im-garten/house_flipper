import type { WallKind } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore, type Tool } from '../state/projectStore';
import { RoomSizeInput } from './RoomSizeInput';
import { ToolIcon } from './ToolIcon';

const TOOLS: readonly { tool: Tool; key: string }[] = [
  { tool: 'select', key: 'V' },
  { tool: 'wall', key: 'W' },
  { tool: 'room', key: 'R' },
  { tool: 'window', key: 'F' },
  { tool: 'door', key: 'T' },
];
const KINDS: readonly WallKind[] = ['exterior', 'interior'];

const btn = (active: boolean) =>
  `flex w-full items-center justify-between rounded px-2 py-1 text-left ${active ? 'bg-slate-800 text-white' : 'hover:bg-slate-200'}`;

/** Drawing and editing tools, stacked vertically in the left panel. */
export function ToolPanel() {
  const { t } = useTranslation();
  const { tool, wallKind, setTool, setWallKind } = useProjectStore(
    useShallow((s) => ({
      tool: s.tool,
      wallKind: s.wallKind,
      setTool: s.setTool,
      setWallKind: s.setWallKind,
    })),
  );
  return (
    <div className="flex flex-col gap-1" role="toolbar" aria-orientation="vertical">
      <span className="px-1 text-xs text-muted">{t('tool.title')}</span>
      {TOOLS.map(({ tool: k, key }) => (
        <div key={k}>
          <button
            type="button"
            className={btn(tool === k)}
            aria-pressed={tool === k}
            onClick={() => setTool(k)}
            title={`${t(`tool.${k}`)} (${key})`}
          >
            <span className="flex items-center gap-2">
              <ToolIcon tool={k} />
              {t(`tool.${k}`)}
            </span>
            <kbd className="font-sans text-xs opacity-60">{key}</kbd>
          </button>
          {k === 'room' && tool === 'room' && <RoomSizeInput />}
          {(k === 'wall' || k === 'room') && tool === k && (
            <div className="mt-1 ml-2 flex flex-wrap gap-1 border-l-2 border-slate-300 pl-1">
              {KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`rounded px-1.5 py-0.5 text-xs ${wallKind === kind ? 'bg-slate-700 text-white' : 'hover:bg-slate-200'}`}
                  aria-pressed={wallKind === kind}
                  onClick={() => setWallKind(kind)}
                >
                  {t(`wallKind.${kind}`)}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

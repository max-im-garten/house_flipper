import type { WallKind } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { selectCanRedo, selectCanUndo, useProjectStore, type Tool } from '../state/projectStore';
import { FileButtons } from './FileButtons';

const TOOLS: readonly { tool: Tool; key: string }[] = [
  { tool: 'select', key: 'V' },
  { tool: 'wall', key: 'W' },
  { tool: 'window', key: 'F' },
  { tool: 'door', key: 'T' },
];
const KINDS: readonly WallKind[] = ['exterior', 'interior'];

const btn = (active: boolean) =>
  `rounded px-3 py-1 text-sm ${active ? 'bg-slate-800 text-white' : 'hover:bg-slate-200'} disabled:opacity-40`;

export function Toolbar() {
  const { t } = useTranslation();
  const store = useProjectStore();
  return (
    <div className="flex items-center gap-1 border-b border-slate-300 bg-white px-2 py-1">
      {TOOLS.map(({ tool, key }) => (
        <button
          key={tool}
          type="button"
          className={btn(store.tool === tool)}
          onClick={() => store.setTool(tool)}
          title={`${t(`tool.${tool}`)} (${key})`}
        >
          {t(`tool.${tool}`)} <span className="text-xs opacity-60">{key}</span>
        </button>
      ))}
      {store.tool === 'wall' && (
        <div className="ml-2 flex gap-1 border-l border-slate-300 pl-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={btn(store.wallKind === k)}
              onClick={() => store.setWallKind(k)}
            >
              {t(`wallKind.${k}`)}
            </button>
          ))}
        </div>
      )}
      <div className="ml-2 flex gap-1 border-l border-slate-300 pl-2">
        <button
          type="button"
          className={btn(false)}
          disabled={!selectCanUndo(store)}
          onClick={store.undo}
          title={`${t('edit.undo')} (Strg+Z)`}
        >
          ↶ {t('edit.undo')}
        </button>
        <button
          type="button"
          className={btn(false)}
          disabled={!selectCanRedo(store)}
          onClick={store.redo}
          title={`${t('edit.redo')} (Strg+Y)`}
        >
          ↷ {t('edit.redo')}
        </button>
      </div>
      <div className="ml-auto">
        <FileButtons />
      </div>
    </div>
  );
}

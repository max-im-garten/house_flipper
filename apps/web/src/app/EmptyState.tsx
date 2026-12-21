import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';
import { loadDemo, openFile } from './fileActions';

const action = 'rounded border border-border px-3 py-1.5 text-left hover:bg-slate-50';

/** Start card on the empty plan: the four ways to begin. Gone as soon as there is a wall. */
export function EmptyState() {
  const { t } = useTranslation();
  const empty = useProjectStore((s) =>
    s.history.present.storeys.every((st) => Object.keys(st.walls).length === 0),
  );
  const drawing = useProjectStore((s) => s.drawing.from !== null);
  const { setTool, setWallKind } = useProjectStore.getState();
  if (!empty || drawing) return null;
  return (
    <div
      className="absolute top-6 left-1/2 w-80 -translate-x-1/2 rounded-lg border border-border bg-white/95 p-4 text-sm shadow-md"
      data-testid="empty-state"
    >
      <h2 className="mb-1 font-semibold">{t('empty.title')}</h2>
      <p className="mb-3 text-xs text-muted">{t('empty.text')}</p>
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          className={action}
          onClick={() => {
            setTool('wall');
            setWallKind('exterior');
          }}
        >
          {t('empty.drawWalls')} <kbd className="text-xs text-muted">W</kbd>
        </button>
        <button type="button" className={action} onClick={() => setTool('room')}>
          {t('empty.addRoom')} <kbd className="text-xs text-muted">R</kbd>
        </button>
        <button type="button" className={action} onClick={loadDemo}>
          {t('demo.load')}
        </button>
        <button type="button" className={action} onClick={() => void openFile()}>
          {t('file.open')}
        </button>
      </div>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { selectCanRedo, selectCanUndo, useProjectStore } from '../state/projectStore';
import { FileButtons } from './FileButtons';
import { PlanViewToggle } from './PlanViewToggle';

const btn = 'rounded px-3 py-1 text-sm hover:bg-slate-200 disabled:opacity-40';

/** Top bar: undo/redo and file actions (the tools live in the left panel). */
export function Toolbar() {
  const { t } = useTranslation();
  const store = useProjectStore();
  return (
    <div className="flex items-center gap-1 border-b border-slate-300 bg-white px-2 py-1">
      <button
        type="button"
        className={btn}
        disabled={!selectCanUndo(store)}
        onClick={store.undo}
        title={`${t('edit.undo')} (Strg+Z)`}
      >
        ↶ {t('edit.undo')}
      </button>
      <button
        type="button"
        className={btn}
        disabled={!selectCanRedo(store)}
        onClick={store.redo}
        title={`${t('edit.redo')} (Strg+Y)`}
      >
        ↷ {t('edit.redo')}
      </button>
      <div className="ml-4">
        <PlanViewToggle />
      </div>
      <div className="ml-auto">
        <FileButtons />
      </div>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { selectCanRedo, selectCanUndo, useProjectStore } from '../state/projectStore';
import { FileButtons } from './FileButtons';
import { PlanViewToggle } from './PlanViewToggle';
import { ProjectName } from './ProjectName';
import { ViewModeToggle } from './ViewModeToggle';

const btn = 'rounded px-2 py-1 text-sm hover:bg-slate-200 disabled:opacity-40';

/** The single top bar: app and project name, undo/redo, Bestand/Maßnahmen, files, view mode. */
export function Toolbar() {
  const { t } = useTranslation();
  const store = useProjectStore();
  return (
    <header className="flex items-center gap-2 border-b border-border bg-white px-3 py-1.5">
      <h1 className="text-lg font-semibold whitespace-nowrap" translate="no">
        {t('app.title')}
      </h1>
      <ProjectName />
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
      <PlanViewToggle />
      <div className="ml-auto flex items-center gap-3">
        <FileButtons />
        <ViewModeToggle />
      </div>
    </header>
  );
}

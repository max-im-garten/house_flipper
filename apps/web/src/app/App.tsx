import { useTranslation } from 'react-i18next';
import { Editor2D } from '../editor2d/Editor2D';
import { Inspector } from '../inspector/Inspector';
import { useProjectStore } from '../state/projectStore';
import { StoreyTabs } from './StoreyTabs';
import { Toolbar } from './Toolbar';
import { useGlobalShortcuts } from './useGlobalShortcuts';
import { useRestoreAutosave } from './useRestoreAutosave';

export function App() {
  const { t } = useTranslation();
  const projectName = useProjectStore((s) => s.history.present.name);
  const ready = useRestoreAutosave();
  useGlobalShortcuts();
  return (
    <div className="flex h-full flex-col bg-slate-100 text-slate-900">
      <header className="flex items-center gap-3 border-b border-slate-300 bg-white px-4 py-2">
        <h1 className="text-lg font-semibold">{t('app.title')}</h1>
        <span className="text-sm text-slate-500">{projectName}</span>
      </header>
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <StoreyTabs />
        <main className="min-w-0 flex-1">{ready && <Editor2D />}</main>
        <Inspector />
      </div>
    </div>
  );
}

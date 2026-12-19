import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useCatalogueStore } from '../constructions/catalogueStore';
import { Editor2D } from '../editor2d/Editor2D';
import { Inspector } from '../inspector/Inspector';
import { Viewer3D } from '../viewer3d/Viewer3D';
import { ViewModeToggle } from './ViewModeToggle';
import { useProjectStore } from '../state/projectStore';
import { LeftPanel } from './LeftPanel';
import { Toolbar } from './Toolbar';
import { useGlobalShortcuts } from './useGlobalShortcuts';
import { useRestoreAutosave } from './useRestoreAutosave';
import { Toaster } from '../ui/Toaster';

export function App() {
  const { t } = useTranslation();
  const projectName = useProjectStore((s) => s.history.present.name);
  const viewMode = useProjectStore((s) => s.viewMode);
  const ready = useRestoreAutosave();
  useGlobalShortcuts();
  useEffect(() => {
    void useCatalogueStore.getState().init();
  }, []);
  return (
    <div className="flex h-full flex-col bg-slate-100 text-slate-900">
      <header className="flex items-center gap-3 border-b border-slate-300 bg-white px-4 py-2">
        <h1 className="text-lg font-semibold">{t('app.title')}</h1>
        <span className="text-sm text-slate-500">{projectName}</span>
        <div className="ml-auto">
          <ViewModeToggle />
        </div>
      </header>
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        {ready && viewMode !== '3d' && (
          <main className="min-w-0 flex-1">
            <Editor2D />
          </main>
        )}
        {ready && viewMode !== '2d' && (
          <section className="min-w-0 flex-1 border-l border-slate-300">
            <Viewer3D />
          </section>
        )}
        <Inspector />
      </div>
      <Toaster />
    </div>
  );
}

import { useEffect } from 'react';
import { useCatalogueStore } from '../constructions/catalogueStore';
import { Editor2D } from '../editor2d/Editor2D';
import { Inspector } from '../inspector/Inspector';
import { Viewer3D } from '../viewer3d/Viewer3D';
import { useProjectStore } from '../state/projectStore';
import { LeftPanel } from './LeftPanel';
import { Toolbar } from './Toolbar';
import { useGlobalShortcuts } from './useGlobalShortcuts';
import { useRestoreAutosave } from './useRestoreAutosave';
import { Toaster } from '../ui/Toaster';
import { RoadmapReport } from '../advisor/RoadmapReport';
import { useUiStore } from '../state/uiStore';

export function App() {
  const viewMode = useProjectStore((s) => s.viewMode);
  const ready = useRestoreAutosave();
  const reportOpen = useUiStore((s) => s.reportOpen);
  useGlobalShortcuts();
  useEffect(() => {
    void useCatalogueStore.getState().init();
  }, []);
  if (reportOpen) return <RoadmapReport />;
  return (
    <div className="flex h-full flex-col bg-slate-100 text-slate-900">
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

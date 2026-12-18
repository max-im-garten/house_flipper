import { useTranslation } from 'react-i18next';
import { Viewer3D } from '../viewer3d/Viewer3D';

export function App() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full flex-col bg-slate-100 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-300 bg-white px-4 py-2">
        <h1 className="text-lg font-semibold">{t('app.title')}</h1>
        <span className="text-xs text-slate-500">{t('app.disclaimer')}</span>
      </header>
      <main className="min-h-0 flex-1" data-testid="viewer">
        <Viewer3D />
      </main>
    </div>
  );
}

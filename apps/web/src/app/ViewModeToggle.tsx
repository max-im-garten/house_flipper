import { useTranslation } from 'react-i18next';
import { useProjectStore, type ViewMode } from '../state/projectStore';

const MODES: readonly ViewMode[] = ['2d', 'split', '3d'];

export function ViewModeToggle() {
  const { t } = useTranslation();
  const mode = useProjectStore((s) => s.viewMode);
  const setMode = useProjectStore((s) => s.setViewMode);
  return (
    <div className="flex rounded border border-slate-300 text-sm" role="group">
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => setMode(m)}
          className={`px-3 py-1 ${mode === m ? 'bg-slate-800 text-white' : 'hover:bg-slate-100'}`}
        >
          {t(`viewMode.${m}`)}
        </button>
      ))}
    </div>
  );
}

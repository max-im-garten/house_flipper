import { useTranslation } from 'react-i18next';
import { useProjectStore, type View3DScope } from '../state/projectStore';

const SCOPES: readonly View3DScope[] = ['all', 'upToActive', 'section'];

/** Overlay buttons: show the whole house, only up to the active storey, or a section through it. */
export function View3DControls() {
  const { t } = useTranslation();
  const scope = useProjectStore((s) => s.view3dScope);
  const setScope = useProjectStore((s) => s.setView3DScope);
  return (
    <div className="absolute top-2 left-2 flex gap-1 rounded bg-white/90 p-1 text-xs shadow">
      {SCOPES.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={scope === s}
          onClick={() => setScope(s)}
          className={`rounded px-2 py-1 ${scope === s ? 'bg-slate-800 text-white' : 'hover:bg-slate-200'}`}
        >
          {t(`view3d.${s}`)}
        </button>
      ))}
    </div>
  );
}

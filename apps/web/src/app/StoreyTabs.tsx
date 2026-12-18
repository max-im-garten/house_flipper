import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore } from '../state/projectStore';

/** Storey switcher, top storey first like a building section. */
export function StoreyTabs() {
  const { t } = useTranslation();
  const { storeys, activeStoreyId, setActiveStorey, addStorey } = useProjectStore(
    useShallow((s) => ({
      storeys: s.history.present.storeys,
      activeStoreyId: s.activeStoreyId,
      setActiveStorey: s.setActiveStorey,
      addStorey: s.addStorey,
    })),
  );
  return (
    <nav className="flex w-40 shrink-0 flex-col gap-1 border-r border-slate-300 bg-slate-50 p-2 text-sm">
      <span className="px-1 text-xs text-slate-500">{t('storey.list')}</span>
      <button
        type="button"
        className="rounded px-2 py-1 text-left text-sky-700 hover:bg-sky-50"
        onClick={addStorey}
      >
        + {t('storey.add')}
      </button>
      {[...storeys].reverse().map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => setActiveStorey(s.id)}
          className={`rounded px-2 py-1 text-left ${s.id === activeStoreyId ? 'bg-slate-800 text-white' : 'hover:bg-slate-200'}`}
        >
          {s.name}
        </button>
      ))}
    </nav>
  );
}

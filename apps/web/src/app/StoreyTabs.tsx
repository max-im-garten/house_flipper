import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore } from '../state/projectStore';

/** Storey switcher, top storey first like a building section. */
export function StoreyTabs() {
  const { t } = useTranslation();
  const { storeys, activeStoreyId, setActiveStorey } = useProjectStore(
    useShallow((s) => ({
      storeys: s.history.present.storeys,
      activeStoreyId: s.activeStoreyId,
      setActiveStorey: s.setActiveStorey,
    })),
  );
  return (
    <nav className="flex w-44 shrink-0 flex-col gap-1 border-r border-slate-300 bg-slate-50 p-2 text-sm">
      <span className="px-1 text-xs text-slate-500">{t('storey.list')}</span>
      <AddStorey />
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

/** "+ Geschoss" with the choice: empty, or with the exterior walls of the storey below. */
function AddStorey() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const addStorey = useProjectStore((s) => s.addStorey);
  const topHasExterior = useProjectStore((s) => {
    const top = s.history.present.storeys[s.history.present.storeys.length - 1];
    return top !== undefined && Object.values(top.walls).some((w) => w.kind === 'exterior');
  });
  const add = (copyExterior: boolean) => {
    addStorey(copyExterior);
    setOpen(false);
  };
  const option = 'rounded px-2 py-1 text-left text-xs hover:bg-sky-100 disabled:opacity-40';
  return (
    <div className="flex flex-col">
      <button
        type="button"
        className="rounded px-2 py-1 text-left text-sky-700 hover:bg-sky-50"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        + {t('storey.add')}
      </button>
      {open && (
        <div className="ml-2 flex flex-col border-l-2 border-sky-200 pl-1">
          <button
            type="button"
            className={option}
            disabled={!topHasExterior}
            onClick={() => add(true)}
          >
            {t('storey.addWithExterior')}
          </button>
          <button type="button" className={option} onClick={() => add(false)}>
            {t('storey.addEmpty')}
          </button>
        </div>
      )}
    </div>
  );
}

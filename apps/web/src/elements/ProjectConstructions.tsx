import { useTranslation } from 'react-i18next';
import type { ElementRef } from '../state/elementRef';
import { selectProject, useProjectStore } from '../state/projectStore';

/** Every construction of the project with its number of users; a click selects them. */
export function ProjectConstructions({
  usage,
}: {
  readonly usage: ReadonlyMap<string, readonly ElementRef[]>;
}) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const setSelection = useProjectStore((s) => s.setElementSelection);
  const defaults = new Set(Object.values(project.defaultConstructions));
  const constructions = Object.values(project.constructions);
  if (constructions.length === 0) return null;
  return (
    <section className="mt-4 border-t border-slate-200 pt-3" data-testid="project-constructions">
      <h3 className="mb-2 font-semibold">{t('elements.constructions')}</h3>
      <ul className="text-sm">
        {constructions.map((c) => {
          const users = usage.get(c.id) ?? [];
          return (
            <li key={c.id}>
              <button
                type="button"
                className="flex w-full items-baseline gap-2 rounded px-1 py-0.5 text-left hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
                title={t('elements.selectUsers')}
                disabled={users.length === 0}
                onClick={() => setSelection(users)}
              >
                <span className="min-w-0 flex-1 truncate">
                  {c.name}
                  <span className="ml-1 text-xs text-slate-500">
                    {t(`elementKind.${c.kind}`)}
                    {defaults.has(c.id) && ` · ${t('elements.default')}`}
                  </span>
                </span>
                <span className="text-xs text-slate-500">
                  {users.length > 0
                    ? t('elements.usage', { count: users.length })
                    : t('elements.unused')}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

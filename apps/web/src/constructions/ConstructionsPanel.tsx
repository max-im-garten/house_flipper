import { addConstruction, ELEMENT_KINDS, type ElementKind } from '@hf/model';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { constructionUsage, elementGroups } from '../elements/elementRows';
import { selectProject, useProjectStore } from '../state/projectStore';
import { measureUsage } from './constructionCommands';
import { ConstructionItem } from './ConstructionItem';
import { showConstruction } from './showConstruction';

function NewButton({ kind }: { readonly kind: ElementKind }) {
  const { t } = useTranslation();
  const apply = useProjectStore((s) => s.apply);
  const create = () => {
    let id: string | undefined;
    apply((p) => {
      const added = addConstruction(p, {
        name: t('elements.newName', { kind: t(`elementKind.${kind}`) }),
        kind,
        layers: [],
      });
      id = added.id;
      return added.project;
    });
    if (id) showConstruction(id);
  };
  return (
    <button
      type="button"
      className="text-xs font-normal text-sky-700 hover:underline"
      data-testid={`construction-new-${kind}`}
      onClick={create}
    >
      {t('constructions.new')}
    </button>
  );
}

/** The "Konstruktionen" tab: every construction of the project, grouped by element kind. */
export function ConstructionsPanel() {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const elements = useMemo(() => constructionUsage(elementGroups(project, [])), [project]);
  const measures = useMemo(() => measureUsage(project), [project]);
  const all = Object.values(project.constructions);
  return (
    <div data-testid="constructions-panel">
      <h2 className="mb-1 font-semibold">{t('constructions.title')}</h2>
      <p className="mb-3 text-xs text-slate-500">{t('constructions.hint')}</p>
      {ELEMENT_KINDS.map((kind) => {
        const list = all.filter((c) => c.kind === kind);
        return (
          <section key={kind} className="mb-3">
            <h3 className="mb-1 flex items-baseline justify-between border-b border-slate-100 text-xs font-semibold text-slate-600">
              {t(`elementKind.${kind}`)}
              <NewButton kind={kind} />
            </h3>
            <ul className="text-sm">
              {list.map((c) => (
                <ConstructionItem
                  key={c.id}
                  c={c}
                  isDefault={project.defaultConstructions[kind] === c.id}
                  elements={elements.get(c.id)?.length ?? 0}
                  measures={measures.get(c.id) ?? 0}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

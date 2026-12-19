import { useTranslation } from 'react-i18next';
import { selectProject, useProjectStore } from '../state/projectStore';
import { BulkConstructionBar } from './BulkConstructionBar';
import { BulkWindowBar } from './BulkWindowBar';
import { commonKind, constructionRefs } from './bulkCommands';
import type { ElementRow } from './elementRows';

/** What can be done with the selected elements: one construction, or one window for all. */
export function SelectionActions(props: {
  readonly rows: readonly ElementRow[];
  readonly usage: ReadonlyMap<string, readonly unknown[]>;
}) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const clear = useProjectStore((s) => s.setElementSelection);
  const refs = props.rows.map((r) => r.ref);
  const cRefs = constructionRefs(refs);
  const kind = cRefs && commonKind(project, cRefs);
  const allOpenings = refs.every((r) => r.type === 'opening');
  return (
    <section
      className="mb-4 rounded border border-amber-300 bg-amber-50/50 p-2"
      data-testid="selection-actions"
    >
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold" data-testid="selection-count">
          {t('elements.selected', { count: refs.length })}
        </span>
        <button type="button" className="text-sky-700 hover:underline" onClick={() => clear([])}>
          {t('elements.clear')}
        </button>
      </div>
      {allOpenings ? (
        <BulkWindowBar rows={props.rows} />
      ) : cRefs && kind ? (
        <BulkConstructionBar refs={cRefs} kind={kind} usage={props.usage} />
      ) : (
        <p className="text-xs text-slate-600">{t('elements.mixed')}</p>
      )}
    </section>
  );
}

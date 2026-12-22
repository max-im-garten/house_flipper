import type { TFunction } from 'i18next';
import { removeMeasure, updateMeasure, type Construction, type Measure } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { ConstructionEditor } from '../constructions/ConstructionPanel';
import { showConstruction } from '../constructions/showConstruction';
import { fmtDec } from '../energy/energyFormat';
import { selectProject, useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';
import { notifyUndoable } from '../ui/toastStore';

/** Shows the building with measures and highlights the measure's elements. */
function show(m: Measure): void {
  useProjectStore.getState().setElementSelection(m.targets);
  useUiStore.getState().setPlanView('measures');
}

/** The measure's new construction, editable in place or in the "Konstruktionen" tab. */
function MeasureConstruction({ construction }: { readonly construction: Construction }) {
  const { t } = useTranslation();
  return (
    <details className="mt-1 ml-6" open={construction.layers.length === 0}>
      <summary className="cursor-pointer text-xs text-sky-700">
        {t('measures.editConstruction')}
      </summary>
      <button
        type="button"
        className="mb-1 text-xs text-sky-700 hover:underline"
        onClick={() => showConstruction(construction.id)}
      >
        {t('constructions.openInTab')}
      </button>
      <ConstructionEditor construction={construction} isDefault={false} />
    </details>
  );
}

/** Short description of what a measure does: construction name, window U or heating change. */
function actionLabel(
  a: Measure['action'],
  constructionName: string | undefined,
  t: TFunction,
): string {
  if (a.type === 'window') return `U = ${fmtDec(a.U_W_m2K ?? 0, 2)}\u00A0W/(m²K)`;
  if (a.type === 'construction') return constructionName ?? '–';
  const parts = [
    a.generator && t(`energy.generator.${a.generator}`),
    a.flowTemp_C !== undefined &&
      a.returnTemp_C !== undefined &&
      `${a.flowTemp_C}/${a.returnTemp_C}\u00A0°C`,
    a.hydraulicallyBalanced && t('measures.balanced'),
  ];
  return parts.filter(Boolean).join(', ');
}

function MeasureItem({ m }: { readonly m: Measure }) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const apply = useProjectStore((s) => s.apply);
  const construction =
    m.action.type === 'construction' ? project.constructions[m.action.constructionId] : undefined;
  const what = actionLabel(m.action, construction?.name, t);
  return (
    <li className="border-b border-slate-100 py-1" data-testid="measure">
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          className="mt-1"
          checked={m.enabled}
          aria-label={t('measures.enabled')}
          data-testid="measure-enabled"
          onChange={() => apply((p) => updateMeasure(p, m.id, { enabled: !m.enabled }))}
        />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            className="block text-left font-medium break-words hover:text-primary"
            title={t('measures.show')}
            data-testid="measure-show"
            onClick={() => show(m)}
          >
            {m.name}
          </button>
          <span className="block text-xs text-muted">
            {t('measures.targets', { count: m.targets.length })} → {what}
          </span>
        </div>
        <button
          type="button"
          className="text-muted hover:text-red-600"
          title={t('measures.delete')}
          aria-label={t('measures.delete')}
          onClick={() => {
            apply((p) => removeMeasure(p, m.id));
            notifyUndoable(t('deleted.measure', { name: m.name }));
          }}
        >
          ×
        </button>
      </div>
      {construction && <MeasureConstruction construction={construction} />}
    </li>
  );
}

/** The planned measures; each can be switched on/off, edited or deleted. */
export function MeasureList() {
  const { t } = useTranslation();
  const measures = useProjectStore((s) => s.history.present.measures);
  if (measures.length === 0) return <p className="mb-3 text-xs text-muted">{t('measures.none')}</p>;
  return (
    <ul className="mb-4 text-sm" data-testid="measure-list">
      {measures.map((m) => (
        <MeasureItem key={m.id} m={m} />
      ))}
    </ul>
  );
}

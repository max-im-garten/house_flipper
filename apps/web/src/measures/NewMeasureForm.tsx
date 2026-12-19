import type { ConstructionId, ElementKind } from '@hf/model';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { constructionsOfKind } from '../constructions/constructionCommands';
import { commonKind, constructionRefs } from '../elements/bulkCommands';
import type { ElementRow } from '../elements/elementRows';
import { parseOptionalNumber } from '../energy/parseNumber';
import { Field, inputClass } from '../inspector/fields';
import type { ConstructionRef, ElementRef } from '../state/elementRef';
import { selectProject, useProjectStore } from '../state/projectStore';
import { copyConstructionOf, createMeasure } from './measureCommands';

const COPY = '__copy';

function useCreate(refs: readonly ElementRef[]) {
  const apply = useProjectStore((s) => s.apply);
  const clear = useProjectStore((s) => s.setElementSelection);
  return (fn: Parameters<typeof apply>[0]) => {
    apply(fn);
    clear([]);
    return refs.length;
  };
}

function ConstructionMeasure(props: {
  readonly refs: readonly ConstructionRef[];
  readonly kind: ElementKind;
}) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const kindName = t(`elementKind.${props.kind}`);
  const [name, setName] = useState(t('measures.defaultName', { kind: kindName }));
  const [choice, setChoice] = useState(COPY);
  const create = useCreate(props.refs);
  const submit = () =>
    create((p) => {
      if (choice !== COPY)
        return createMeasure(p, name, props.refs, {
          type: 'construction',
          constructionId: choice as ConstructionId,
        });
      const copy = copyConstructionOf(p, props.refs, props.kind, name);
      return createMeasure(copy.project, name, props.refs, {
        type: 'construction',
        constructionId: copy.id,
      });
    });
  return (
    <>
      <Field label={t('measures.name')}>
        <input
          className={inputClass}
          value={name}
          data-testid="measure-name"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label={t('measures.newConstruction', { kind: kindName })}>
        <select
          className={inputClass}
          value={choice}
          data-testid="measure-construction"
          onChange={(e) => setChoice(e.target.value)}
        >
          <option value={COPY}>{t('measures.copyCurrent')}</option>
          {constructionsOfKind(project, props.kind).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <CreateButton onClick={submit} />
    </>
  );
}

function WindowMeasure({ refs }: { readonly refs: readonly ElementRef[] }) {
  const { t } = useTranslation();
  const [name, setName] = useState(t('measures.defaultWindowName'));
  const [u, setU] = useState('0,9');
  const parsed = parseOptionalNumber(u, 0.1, 6);
  const value = parsed === 'invalid' ? undefined : parsed.value;
  const create = useCreate(refs);
  return (
    <>
      <Field label={t('measures.name')}>
        <input
          className={inputClass}
          value={name}
          data-testid="measure-name"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label={t('thermal.manualU')}>
        <input
          className={inputClass}
          value={u}
          inputMode="decimal"
          data-testid="measure-u"
          onChange={(e) => setU(e.target.value)}
        />
      </Field>
      <CreateButton
        disabled={value === undefined}
        onClick={() =>
          value !== undefined &&
          create((p) => createMeasure(p, name, refs, { type: 'window', U_W_m2K: value }))
        }
      />
    </>
  );
}

function CreateButton(props: { readonly onClick: () => void; readonly disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="rounded bg-sky-600 px-3 py-1 text-white disabled:opacity-50"
      data-testid="measure-create"
      disabled={props.disabled ?? false}
      onClick={props.onClick}
    >
      {t('measures.create')}
    </button>
  );
}

/** Plans a measure for the selected elements: a new construction, or new windows. */
export function NewMeasureForm({ rows }: { readonly rows: readonly ElementRow[] }) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const refs = rows.map((r) => r.ref);
  const cRefs = constructionRefs(refs);
  const kind = cRefs && commonKind(project, cRefs);
  const key = rows.map((r) => r.key).join();
  return (
    <section
      className="mb-4 rounded border border-sky-300 bg-sky-50/50 p-2"
      data-testid="new-measure"
    >
      <h3 className="mb-2 font-semibold">
        {t('measures.new')} · {t('elements.selected', { count: rows.length })}
      </h3>
      {refs.every((r) => r.type === 'opening') ? (
        <WindowMeasure key={key} refs={refs} />
      ) : cRefs && kind ? (
        <ConstructionMeasure key={key} refs={cRefs} kind={kind} />
      ) : (
        <p className="text-xs text-slate-600">{t('elements.mixed')}</p>
      )}
    </section>
  );
}

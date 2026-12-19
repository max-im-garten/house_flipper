import type { ConstructionId, ElementKind } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { constructionsOfKind, elementConstruction } from '../constructions/constructionCommands';
import { ConstructionEditor } from '../constructions/ConstructionPanel';
import { Field, inputClass } from '../inspector/fields';
import type { ConstructionRef } from '../state/elementRef';
import { selectProject, useProjectStore } from '../state/projectStore';
import { assignAll, copyAndAssignAll } from './bulkCommands';

const DEFAULT_VALUE = '';
const MIXED = '__mixed';
const COPY = '__copy';

/** One construction for all selected elements of one kind, and its layer editor. */
export function BulkConstructionBar(props: {
  readonly refs: readonly ConstructionRef[];
  readonly kind: ElementKind;
  /** Number of elements per construction id in the whole project. */
  readonly usage: ReadonlyMap<string, readonly unknown[]>;
}) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const apply = useProjectStore((s) => s.apply);
  const { refs, kind } = props;
  const infos = refs.map((r) => elementConstruction(project, r));
  const own = new Set(infos.map((i) => i?.ownId ?? DEFAULT_VALUE));
  const effective = new Set(infos.map((i) => i?.construction?.id));
  const [ownOnly] = own;
  const [shared] = effective;
  const value = own.size === 1 ? (ownOnly ?? DEFAULT_VALUE) : MIXED;
  const sharedConstruction =
    effective.size === 1 && shared ? project.constructions[shared] : undefined;
  const kindName = t(`elementKind.${kind}`);

  const onChange = (v: string) => {
    if (v === COPY) {
      const source = infos[0]?.construction?.name;
      const name = source
        ? t('elements.copyName', { name: source })
        : t('elements.newName', { kind: kindName });
      apply((p) => copyAndAssignAll(p, refs, kind, name).project);
    } else apply((p) => assignAll(p, refs, (v || undefined) as ConstructionId | undefined));
  };

  return (
    <>
      <ConstructionChoice
        kind={kind}
        value={value}
        label={`${t('elements.assign')} (${kindName})`}
        onChange={onChange}
      />
      {sharedConstruction ? (
        <>
          <p className="mb-2 text-xs text-slate-500">
            {t('elements.sharedHint', {
              count: props.usage.get(sharedConstruction.id)?.length ?? 0,
            })}
          </p>
          <ConstructionEditor
            construction={sharedConstruction}
            isDefault={value === DEFAULT_VALUE}
          />
        </>
      ) : (
        effective.size > 1 && (
          <p className="text-xs text-slate-500">{t('elements.differentConstructions')}</p>
        )
      )}
    </>
  );
}

function ConstructionChoice(props: {
  readonly kind: ElementKind;
  readonly value: string;
  readonly label: string;
  readonly onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const defaultId = project.defaultConstructions[props.kind];
  const defaultName = defaultId ? project.constructions[defaultId]?.name : undefined;
  return (
    <Field label={props.label}>
      <select
        className={inputClass}
        value={props.value}
        data-testid="bulk-construction"
        onChange={(e) => props.onChange(e.target.value)}
      >
        {props.value === MIXED && (
          <option value={MIXED} disabled>
            {t('elements.mixedValue')}
          </option>
        )}
        <option value={DEFAULT_VALUE}>
          {defaultName ? t('elements.standard', { name: defaultName }) : t('elements.standardNone')}
        </option>
        {constructionsOfKind(project, props.kind)
          .filter((c) => c.id !== defaultId)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        <option value={COPY}>{t('elements.copyNew')}</option>
      </select>
    </Field>
  );
}

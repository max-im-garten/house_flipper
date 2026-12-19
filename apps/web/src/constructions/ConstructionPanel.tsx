import {
  hasReferenceLine,
  stackOf,
  updateConstruction,
  type Construction,
  type ConstructionId,
} from '@hf/model';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CommitInput, Field, inputClass } from '../inspector/fields';
import { selectProject, useProjectStore } from '../state/projectStore';
import { useCatalogueStore } from './catalogueStore';
import {
  assignConstruction,
  constructionsOfKind,
  copyAsOwn,
  createConstructionFor,
  elementConstruction,
} from './constructionCommands';
import type { ConstructionRef } from '../state/elementRef';
import { computeConstruction } from '@hf/energy';
import { CrossSection } from './section/CrossSection';
import { LayerStackEditor } from './LayerStackEditor';
import { ResultView } from './ResultView';

const DEFAULT_VALUE = '';

/** Construction of one element: choose/default/copy, edit layers, see U-value and Glaser. */
export function ConstructionPanel({ elementRef }: { readonly elementRef: ConstructionRef }) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const apply = useProjectStore((s) => s.apply);
  const info = elementConstruction(project, elementRef);
  if (!info) return null;
  const kindName = t(`elementKind.${info.kind}`);
  const c = info.construction;
  return (
    <section className="mt-4 border-t border-slate-200 pt-3" data-testid="construction-panel">
      <h3 className="mb-2 font-semibold">{t('construction.title')}</h3>
      <ConstructionSelect elementRef={elementRef} />
      {c ? (
        <ConstructionEditor construction={c} isDefault={info.ownId === undefined} />
      ) : (
        <button
          type="button"
          className="rounded bg-sky-600 px-3 py-1 text-white"
          data-testid="create-construction"
          onClick={() => apply((p) => createConstructionFor(p, elementRef, kindName, []))}
        >
          {t('construction.create')}
        </button>
      )}
      {c && (
        <button
          type="button"
          className="mt-1 text-xs text-sky-700 hover:underline"
          onClick={() => apply((p) => copyAsOwn(p, elementRef, `${c.name} (2)`))}
        >
          {t('construction.copy')}
        </button>
      )}
    </section>
  );
}

/** Name, result, cross-section and layer stack of one construction (shared by all its users). */
export function ConstructionEditor(props: {
  readonly construction: Construction;
  readonly isDefault: boolean;
}) {
  const { t } = useTranslation();
  const apply = useProjectStore((s) => s.apply);
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const c = props.construction;
  const result = useMemo(() => computeConstruction(c, catalogue), [c, catalogue]);
  return (
    <>
      {props.isDefault && (
        <p className="mb-2 text-xs text-amber-700">{t('construction.editingDefault')}</p>
      )}
      <Field label={t('construction.name')}>
        <CommitInput
          key={c.id + c.name}
          value={c.name}
          onCommit={(name) => apply((p) => updateConstruction(p, c.id, { name }))}
        />
      </Field>
      <ResultView result={result} />
      <CrossSection layers={c.layers} catalogue={catalogue} glaser={result.glaser} />
      <LayerStackEditor
        stack={stackOf(c)}
        withReference={hasReferenceLine(c)}
        sideLabels={
          c.kind === 'interiorWall'
            ? { a: t('wall.sideA'), b: t('wall.sideB') }
            : { a: t('construction.inside'), b: t('construction.outside') }
        }
        onChange={({ layers, referenceIndex }) =>
          apply((p) =>
            updateConstruction(
              p,
              c.id,
              hasReferenceLine(c) ? { layers, referenceIndex } : { layers },
            ),
          )
        }
      />
    </>
  );
}

function ConstructionSelect({ elementRef }: { readonly elementRef: ConstructionRef }) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const apply = useProjectStore((s) => s.apply);
  const info = elementConstruction(project, elementRef);
  if (!info) return null;
  const kindName = t(`elementKind.${info.kind}`);
  const defaultId = project.defaultConstructions[info.kind];
  const defaultName = defaultId ? project.constructions[defaultId]?.name : undefined;
  return (
    <Field label={t('construction.source')}>
      <select
        className={inputClass}
        value={info.ownId ?? DEFAULT_VALUE}
        data-testid="construction-select"
        onChange={(e) =>
          apply((p) =>
            assignConstruction(
              p,
              elementRef,
              (e.target.value || undefined) as ConstructionId | undefined,
            ),
          )
        }
      >
        <option value={DEFAULT_VALUE}>
          {defaultName
            ? `${t('construction.default', { kind: kindName })}: ${defaultName}`
            : t('construction.noDefault', { kind: kindName })}
        </option>
        {constructionsOfKind(project, info.kind)
          .filter((x) => x.id !== defaultId)
          .map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
      </select>
    </Field>
  );
}

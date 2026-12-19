import { computeConstruction } from '@hf/energy';
import { removeConstruction, setDefaultConstruction, type Construction } from '@hf/model';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDec } from '../energy/energyFormat';
import { useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';
import { notifyUndoable } from '../ui/toastStore';
import { useCatalogueStore } from './catalogueStore';
import { duplicateConstruction } from './constructionCommands';
import { ConstructionEditor } from './ConstructionPanel';
import { showConstruction } from './showConstruction';

const linkClass = 'text-sky-700 hover:underline disabled:text-slate-300 disabled:no-underline';

function Actions(props: { readonly c: Construction; readonly isDefault: boolean }) {
  const { t } = useTranslation();
  const apply = useProjectStore((s) => s.apply);
  const { c } = props;
  const copy = () => {
    let copyId: string | undefined;
    apply((p) => {
      const d = duplicateConstruction(p, c.id, t('elements.copyName', { name: c.name }));
      copyId = d.id;
      return d.project;
    });
    if (copyId) showConstruction(copyId);
  };
  return (
    <div className="mt-1 mb-2 flex gap-3 text-xs">
      <button type="button" className={linkClass} data-testid="construction-copy" onClick={copy}>
        {t('constructions.copy')}
      </button>
      <button
        type="button"
        className={linkClass}
        disabled={props.isDefault}
        onClick={() => apply((p) => setDefaultConstruction(p, c.kind, c.id))}
      >
        {t('constructions.makeDefault')}
      </button>
      <button
        type="button"
        className="text-red-700 hover:underline"
        data-testid="construction-delete"
        onClick={() => {
          apply((p) => removeConstruction(p, c.id));
          notifyUndoable(t('deleted.construction', { name: c.name }));
        }}
      >
        {t('constructions.delete')}
      </button>
    </div>
  );
}

/** One construction: summary line; expanded, its actions and the layer editor. */
export function ConstructionItem(props: {
  readonly c: Construction;
  readonly isDefault: boolean;
  readonly elements: number;
  readonly measures: number;
}) {
  const { t } = useTranslation();
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const open = useUiStore((s) => s.openConstructionId === props.c.id);
  const setOpen = useUiStore((s) => s.setOpenConstruction);
  const { c } = props;
  const U = useMemo(() => computeConstruction(c, catalogue).u?.U_W_m2K, [c, catalogue]);
  const usage = [
    props.elements > 0 ? t('elements.usage', { count: props.elements }) : '',
    props.measures > 0 ? t('constructions.inMeasures', { count: props.measures }) : '',
  ].filter(Boolean);
  return (
    <li className={`rounded ${open ? 'bg-slate-50 p-2' : ''}`} data-testid="construction-item">
      <button
        type="button"
        className="flex w-full items-baseline gap-2 px-1 py-0.5 text-left hover:bg-slate-100"
        aria-expanded={open}
        onClick={() => setOpen(open ? null : c.id)}
      >
        <span className="min-w-0 flex-1 truncate font-medium">
          {c.name}
          {props.isDefault && (
            <span className="ml-1 text-xs font-normal text-slate-500">
              · {t('elements.default')}
            </span>
          )}
        </span>
        <span className="text-xs text-slate-500">{usage.join(' · ') || t('elements.unused')}</span>
        <span className="w-16 text-right text-xs tabular-nums">
          {U === undefined ? '–' : `U ${fmtDec(U, 2)}`}
        </span>
      </button>
      {open && (
        <>
          <Actions c={c} isDefault={props.isDefault} />
          <ConstructionEditor construction={c} isDefault={false} />
        </>
      )}
    </li>
  );
}

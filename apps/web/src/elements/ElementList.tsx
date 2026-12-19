import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDec } from '../energy/energyFormat';
import { elementRefKey } from '../state/elementRef';
import { useProjectStore } from '../state/projectStore';
import { rowLabel } from './elementLabel';
import type { ElementGroup, ElementRow } from './elementRows';

function Checkbox(props: {
  readonly checked: boolean;
  readonly indeterminate?: boolean;
  readonly onChange: () => void;
  readonly label: string;
  readonly testId?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = props.indeterminate ?? false;
  }, [props.indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="mt-0.5 shrink-0"
      checked={props.checked}
      aria-label={props.label}
      data-testid={props.testId}
      onChange={props.onChange}
    />
  );
}

const fmtU = (u: number | undefined) => (u === undefined ? '–' : fmtDec(u, 2));
const fmtH = (h: number | undefined) => (h === undefined ? '–' : fmtDec(h, 1));

function Row({ row, selected }: { readonly row: ElementRow; readonly selected: boolean }) {
  const { t } = useTranslation();
  const toggle = useProjectStore((s) => s.toggleElement);
  const setSelection = useProjectStore((s) => s.setElementSelection);
  const label = rowLabel(row, t);
  const c = row.construction;
  const detail = c ? (c.name ?? t('elements.noConstruction')) : undefined;
  return (
    <li
      className={`flex items-start gap-2 rounded px-1 py-0.5 ${selected ? 'bg-amber-100' : 'hover:bg-slate-50'}`}
      data-testid="element-row"
      data-element-key={row.key}
    >
      <Checkbox checked={selected} onChange={() => toggle(row.ref)} label={label} />
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={() => setSelection([row.ref])}
      >
        <span className="block truncate">{label}</span>
        {detail && (
          <span className="block truncate text-xs text-slate-500">
            {detail}
            {c?.isDefault && c.id && ` · ${t('elements.default')}`}
          </span>
        )}
      </button>
      <span className="w-10 text-right tabular-nums">{fmtU(row.U_W_m2K)}</span>
      <span className="w-12 text-right text-slate-600 tabular-nums">{fmtH(row.H_W_K)}</span>
    </li>
  );
}

function Group({
  group,
  selected,
}: {
  readonly group: ElementGroup;
  readonly selected: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  const elementSelection = useProjectStore((s) => s.elementSelection);
  const setSelection = useProjectStore((s) => s.setElementSelection);
  const n = group.rows.filter((r) => selected.has(r.key)).length;
  const all = n === group.rows.length;
  const keys = new Set(group.rows.map((r) => r.key));
  const toggleAll = () => {
    const rest = elementSelection.filter((r) => !keys.has(elementRefKey(r)));
    setSelection(all ? rest : [...rest, ...group.rows.map((r) => r.ref)]);
  };
  const H = group.rows.reduce((s, r) => s + (r.H_W_K ?? 0), 0);
  const label = t(`elements.group.${group.kind}`);
  return (
    <div className="mb-2" data-testid={`element-group-${group.kind}`}>
      <div className="flex items-center gap-2 border-b border-slate-100 px-1 py-0.5 text-xs font-semibold text-slate-600">
        <Checkbox
          checked={all}
          indeterminate={n > 0 && !all}
          onChange={toggleAll}
          label={label}
          testId={`element-group-check-${group.kind}`}
        />
        <span className="flex-1">
          {label} ({group.rows.length})
        </span>
        <span className="w-12 text-right tabular-nums">{H > 0 ? fmtH(H) : ''}</span>
      </div>
      <ul>
        {group.rows.map((r) => (
          <Row key={r.key} row={r} selected={selected.has(r.key)} />
        ))}
      </ul>
    </div>
  );
}

/** All elements per storey and kind, with checkboxes for the multi-selection. */
export function ElementList(props: {
  readonly groups: readonly ElementGroup[];
  readonly selected: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  return (
    <div className="text-sm" data-testid="element-list">
      <div className="mb-1 flex justify-end gap-2 px-1 text-xs text-slate-500">
        <span className="w-10 text-right">U</span>
        <span className="w-12 text-right">H W/K</span>
      </div>
      {props.groups.map((g, i) => {
        const heading = props.groups[i - 1]?.storeyId !== g.storeyId;
        return (
          <div key={`${g.storeyId}:${g.kind}`}>
            {heading && <h4 className="mt-2 mb-1 font-semibold">{g.storeyName}</h4>}
            <Group group={g} selected={props.selected} />
          </div>
        );
      })}
      {props.groups.length === 0 && <p className="text-slate-500">{t('elements.hint')}</p>}
    </div>
  );
}

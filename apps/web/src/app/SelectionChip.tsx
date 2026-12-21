import { useTranslation } from 'react-i18next';
import { useProjectStore, type PanelTab } from '../state/projectStore';

/** Which tab edits the current selection: single elements in "Auswahl", sets in "Bauteile". */
function editingTab(single: boolean, current: PanelTab): PanelTab {
  if (single) return 'selection';
  return current === 'measures' ? 'measures' : 'elements';
}

/**
 * One place that always says what is selected, in 2D and 3D alike: "Wand gewählt" or
 * "3 Bauteile gewählt". Clicking it opens the tab that edits the selection; × clears it (Esc).
 */
export function SelectionChip({ position }: { readonly position: string }) {
  const { t } = useTranslation();
  const selection = useProjectStore((s) => s.selection);
  const count = useProjectStore((s) => s.elementSelection.length);
  const panelTab = useProjectStore((s) => s.panelTab);
  if (!selection && count === 0) return null;
  const label = selection
    ? t(`selectionChip.${selection.kind}`)
    : t('selectionChip.elements', { count });
  const target = editingTab(selection !== null, panelTab);
  const { setPanelTab, select } = useProjectStore.getState();
  return (
    <div
      className={`absolute ${position} flex items-center overflow-hidden rounded-full border border-highlight bg-white text-xs shadow`}
      data-testid="selection-chip"
      role="status"
      aria-live="polite"
    >
      <button
        type="button"
        className="px-3 py-1 font-medium hover:bg-amber-50"
        onClick={() => setPanelTab(target)}
        title={t('selectionChip.open')}
      >
        <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-highlight" />
        {label}
      </button>
      <button
        type="button"
        className="border-l border-border px-2 py-1 text-muted hover:bg-slate-100"
        onClick={() => select(null)}
        aria-label={t('selectionChip.clear')}
        title={t('selectionChip.clear')}
        data-testid="selection-clear"
      >
        ×
      </button>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { useCatalogueStore } from '../constructions/catalogueStore';
import { fmt } from '../constructions/format';
import { CommitInput, Field, inputClass } from '../inspector/fields';
import { useProjectStore } from '../state/projectStore';
import { setThermalAll } from './bulkCommands';
import type { ElementRow } from './elementRows';

const MIXED = '__mixed';

/** Window product and manual U-value for all selected windows/doors. */
export function BulkWindowBar({ rows }: { readonly rows: readonly ElementRow[] }) {
  const { t } = useTranslation();
  const apply = useProjectStore((s) => s.apply);
  const project = useProjectStore((s) => s.history.present);
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const refs = rows.map((r) => r.ref);
  const openings = refs.flatMap((r) =>
    r.type === 'opening'
      ? [project.storeys.find((s) => s.id === r.storeyId)?.openings[r.openingId]]
      : [],
  );
  const windowIds = new Set(openings.map((o) => o?.windowId ?? ''));
  const us = new Set(openings.map((o) => o?.U_W_m2K));
  const [windowId] = windowIds;
  const [u] = us;
  const product = windowIds.size === 1 ? (windowId ?? '') : MIXED;
  const manual = us.size === 1 && u !== undefined ? String(u).replace('.', ',') : '';
  const set = (thermal: Parameters<typeof setThermalAll>[2]) =>
    apply((p) => setThermalAll(p, refs, thermal));
  return (
    <>
      <h4 className="mb-2 text-xs font-semibold text-slate-600">{t('elements.windowsTitle')}</h4>
      <Field label={t('thermal.window')}>
        <select
          className={inputClass}
          value={product}
          data-testid="bulk-window-product"
          onChange={(e) => set({ windowId: e.target.value || undefined })}
        >
          {product === MIXED && (
            <option value={MIXED} disabled>
              {t('elements.mixedValue')}
            </option>
          )}
          <option value="">{t('thermal.none')}</option>
          {catalogue.windows
            .filter((w) => w.Uw_W_m2K !== undefined)
            .map((w) => (
              <option key={w.id} value={w.id}>
                {w.description} (Uw {fmt(w.Uw_W_m2K ?? 0, 2)})
              </option>
            ))}
        </select>
      </Field>
      <Field label={t('thermal.manualU')}>
        <CommitInput
          key={rows.map((r) => r.key).join() + manual}
          value={manual}
          inputMode="decimal"
          {...(us.size > 1 ? { placeholder: t('elements.mixedValue') } : {})}
          testId="bulk-opening-u"
          onCommit={(text) => {
            const n = Number(text.replace(',', '.'));
            set({ U_W_m2K: text.trim() === '' || !Number.isFinite(n) ? undefined : n });
          }}
        />
      </Field>
    </>
  );
}

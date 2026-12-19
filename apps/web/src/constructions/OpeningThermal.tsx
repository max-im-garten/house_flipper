import { setOpeningThermal, type Opening } from '@hf/model';
import { effectiveOpeningU } from './effectiveOpeningU';
import { useTranslation } from 'react-i18next';
import { CommitInput, Field, inputClass, ReadOnly } from '../inspector/fields';
import { useProjectStore } from '../state/projectStore';
import { useCatalogueStore } from './catalogueStore';
import { fmt } from './format';

/** Window product and manual U-value of a window or door. */
export function OpeningThermal({ opening }: { readonly opening: Opening }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const set = (thermal: Parameters<typeof setOpeningThermal>[2]) =>
    applyToStorey((s) => setOpeningThermal(s, opening.id, thermal));
  const u = effectiveOpeningU(opening, (id) => catalogue.window(id)?.Uw_W_m2K);
  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      {opening.kind === 'window' && (
        <Field label={t('thermal.window')}>
          <select
            className={inputClass}
            value={opening.windowId ?? ''}
            data-testid="window-product"
            onChange={(e) => set({ windowId: e.target.value || undefined })}
          >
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
      )}
      <Field label={t('thermal.manualU')}>
        <CommitInput
          key={opening.id + String(opening.U_W_m2K)}
          value={opening.U_W_m2K === undefined ? '' : String(opening.U_W_m2K).replace('.', ',')}
          inputMode="decimal"
          testId="opening-u"
          onCommit={(text) => {
            const n = Number(text.replace(',', '.'));
            set({ U_W_m2K: text.trim() === '' || !Number.isFinite(n) ? undefined : n });
          }}
        />
      </Field>
      <ReadOnly
        label={t('thermal.effectiveU')}
        value={u === undefined ? '–' : `${fmt(u, 2)} W/m²K`}
        testId="opening-effective-u"
      />
    </div>
  );
}

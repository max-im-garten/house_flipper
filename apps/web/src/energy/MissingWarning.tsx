import type { MissingU } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { fmtDec } from './energyFormat';

/** Lists envelope parts left out of the balance because they have no U-value yet. */
export function MissingWarning({ missing }: { readonly missing: readonly MissingU[] }) {
  const { t } = useTranslation();
  if (missing.length === 0) return null;
  const byKind = new Map<MissingU['kind'], number>();
  for (const m of missing) byKind.set(m.kind, (byKind.get(m.kind) ?? 0) + m.area_m2);
  return (
    <div
      className="mb-3 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900"
      data-testid="energy-missing"
    >
      <p className="mb-1 font-semibold">{t('energy.missing.title')}</p>
      <ul className="ml-4 list-disc">
        {[...byKind].map(([kind, area]) => (
          <li key={kind}>
            {t(`energy.surface.${kind}`)}: {`${fmtDec(area, 1)}\u00A0m²`}
          </li>
        ))}
      </ul>
      <p className="mt-1">{t('energy.missing.help')}</p>
    </div>
  );
}

import type { GlaserResult } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { ReadOnly } from '../inspector/fields';
import type { ConstructionResult } from '@hf/energy';
import { fmt } from './format';

const VERDICT_CLASS: Readonly<Record<GlaserResult['verdict'], string>> = {
  noCondensation: 'text-green-700',
  ok: 'text-green-700',
  tooMuchCondensate: 'text-red-700',
  doesNotDryOut: 'text-red-700',
};

/** U-value and Glaser verdict of a construction. */
export function ResultView({ result }: { readonly result: ConstructionResult }) {
  const { t } = useTranslation();
  if (result.problems.length > 0) {
    return (
      <p className="mb-2 text-xs text-red-700">
        {t('result.problems', { ids: result.problems.join(', ') })}
      </p>
    );
  }
  const { u, glaser } = result;
  if (!u) return null;
  return (
    <div className="mb-3 rounded bg-slate-50 p-2" data-testid="construction-result">
      <ReadOnly label={t('result.U')} value={`${fmt(u.U_W_m2K, 3)}\u00A0W/m²K`} testId="u-value" />
      {result.UWithBridges_W_m2K !== undefined && (
        <ReadOnly
          label={t('result.UBridges')}
          value={`${fmt(result.UWithBridges_W_m2K, 3)}\u00A0W/m²K`}
        />
      )}
      <ReadOnly label={t('result.R')} value={`${fmt(u.R_T_m2K_W, 2)}\u00A0m²K/W`} />
      {u.relativeError > 0 && (
        <ReadOnly label={t('result.error')} value={`${fmt(u.relativeError * 100, 1)}\u00A0%`} />
      )}
      <p className="mt-2 text-xs text-slate-500">{t('result.glaser')}</p>
      {glaser ? (
        <p className={`text-sm ${VERDICT_CLASS[glaser.verdict]}`} data-testid="glaser-verdict">
          {t(`result.${glaser.verdict}`, {
            mc: fmt(glaser.condensate_kg_m2, 3),
            mev: fmt(glaser.evaporation_kg_m2, 3),
            limit: fmt(glaser.limit_kg_m2, 1),
          })}
        </p>
      ) : (
        <p className="text-xs text-slate-500">{t('result.notRequired')}</p>
      )}
      <p className="mt-2 text-xs text-slate-400">{t('result.estimate')}</p>
    </div>
  );
}

import type { Variant } from '@hf/advisor';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt } from '../energy/energyFormat';

const line = 'text-xs text-slate-700';

/** Yearly effect: savings (or, for a heat pump, higher costs with less CO₂) and the class after. */
export function VariantEffect(props: { readonly variant: Variant }) {
  const { t } = useTranslation();
  const e = props.variant.effect;
  const text =
    e.costs_EUR_a >= 0
      ? t('advisor.row.saves', {
          kWh: fmtInt(e.finalEnergy_kWh_a),
          eur: fmtInt(e.costs_EUR_a),
          co2: fmtInt(e.co2_kg_a),
        })
      : t('advisor.row.costsMore', { eur: fmtInt(-e.costs_EUR_a), co2: fmtInt(e.co2_kg_a) });
  return (
    <p className={line}>
      {text} · {t('advisor.row.class', { cls: e.efficiencyClass })}
    </p>
  );
}

/** Installed cost range, base subsidy and simple payback. */
export function VariantInvestment(props: { readonly variant: Variant }) {
  const { t } = useTranslation();
  const inv = props.variant.investment;
  if (!inv) return <p className="text-xs text-muted">{t('advisor.row.noPrice')}</p>;
  const range =
    inv.cost_min_EUR === inv.cost_max_EUR
      ? t('advisor.row.costOne', { min: fmtInt(inv.cost_min_EUR), year: inv.priceYear })
      : t('advisor.row.cost', {
          min: fmtInt(inv.cost_min_EUR),
          max: fmtInt(inv.cost_max_EUR),
          year: inv.priceYear,
        });
  return (
    <p className={line} data-testid="variant-investment">
      {range}
      {inv.funding_EUR > 0 && <> · {t('advisor.row.funding', { eur: fmtInt(inv.funding_EUR) })}</>}
      {' · '}
      {inv.payback_a === undefined
        ? t('advisor.row.noPayback')
        : t('advisor.row.payback', { years: fmtInt(inv.payback_a) })}
    </p>
  );
}

/** Manufacturing CO₂: fossil emissions and stored carbon side by side, never netted. */
export function VariantCarbon(props: {
  readonly variant: Variant;
  readonly nameOf: (materialId: string) => string;
  /** The insulation itself has no EPD data: the sums would only cover the finish, so hide them. */
  readonly insulationMissing: boolean;
}) {
  const { t } = useTranslation();
  const { embodied, co2Payback_a } = props.variant;
  if (!embodied) return null;
  const stored = -embodied.stored_kgCO2e;
  return (
    <div className="text-xs text-slate-700" data-testid="variant-carbon">
      {!props.insulationMissing && (
        <p>
          {stored >= 1
            ? t('advisor.row.embodied', {
                fossil: fmtInt(embodied.fossil_kgCO2e),
                stored: fmtInt(stored),
              })
            : t('advisor.row.embodiedFossil', { fossil: fmtInt(embodied.fossil_kgCO2e) })}
        </p>
      )}
      {co2Payback_a !== undefined && (
        <p>{t('advisor.row.co2Payback', { years: fmtDec(co2Payback_a, 1) })}</p>
      )}
      {embodied.generic.length > 0 && (
        <p className="text-muted">
          {t('advisor.row.embodiedGeneric', {
            names: embodied.generic.map(props.nameOf).join(', '),
          })}
        </p>
      )}
      {embodied.missing.length > 0 && (
        <p className="text-muted">
          {t('advisor.row.embodiedMissing', {
            names: embodied.missing.map(props.nameOf).join(', '),
          })}
        </p>
      )}
    </div>
  );
}

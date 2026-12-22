import type { Recommendation, Variant } from '@hf/advisor';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { recommendationTitle } from './variantLabels';
import { VariantRow } from './VariantRow';

function Facts(props: { readonly rec: Recommendation }) {
  const { t } = useTranslation();
  const f = props.rec.facts;
  const lines: string[] = [];
  if (f.U_now_W_m2K !== undefined && f.U_limit_W_m2K !== undefined)
    lines.push(
      t('advisor.facts.U', {
        now: fmtDec(f.U_now_W_m2K, 2),
        limit: fmtDec(f.U_limit_W_m2K, 2),
        target: fmtDec(f.U_target_W_m2K ?? f.U_limit_W_m2K, 2),
        area: fmtInt(f.area_m2 ?? 0),
      }),
    );
  if (props.rec.legalNote) lines.push(t(`advisor.legal.${props.rec.legalNote}`));
  if (props.rec.kind === 'hydraulicBalance') lines.push(t('advisor.hint.hydraulicBalance'));
  if (props.rec.kind === 'heatPump') {
    const temps = { flow: f.flowTemp_C, ret: f.returnTemp_C };
    lines.push(
      f.shortRooms && f.shortRooms.length > 0
        ? t('advisor.hint.shortRooms', { ...temps, rooms: f.shortRooms.join(', ') })
        : t('advisor.hint.roomsOk', temps),
      t('advisor.hint.heatPump'),
    );
  }
  return (
    <>
      {lines.map((l) => (
        <p key={l} className="text-xs text-muted">
          {l}
        </p>
      ))}
    </>
  );
}

/** One recommendation with its facts and variants (ecological ones first if asked). */
export function RecommendationCard(props: {
  readonly rec: Recommendation;
  readonly ecoFirst: boolean;
}) {
  const { t } = useTranslation();
  const { rec } = props;
  const variants: readonly Variant[] = props.ecoFirst
    ? [...rec.variants].sort((a, b) => Number(b.ecological) - Number(a.ecological))
    : rec.variants;
  return (
    <section
      className="mb-3 rounded border border-slate-200 p-2"
      data-testid={`recommendation-${rec.kind}`}
      aria-label={recommendationTitle(rec, t)}
    >
      <h3 className="font-semibold">
        {recommendationTitle(rec, t)}
        {rec.legalNote && (
          <span className="ml-2 rounded bg-amber-100 px-1 text-[11px] font-medium text-amber-900">
            {t('advisor.legalDuty')}
          </span>
        )}
      </h3>
      <Facts rec={rec} />
      <ul className="mt-1">
        {variants.map((v) => (
          <VariantRow key={v.id} rec={rec} variant={v} />
        ))}
      </ul>
    </section>
  );
}

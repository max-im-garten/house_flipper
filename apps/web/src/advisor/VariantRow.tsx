import type { Recommendation, Variant } from '@hf/advisor';
import { useTranslation } from 'react-i18next';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { EcoBadge } from '../constructions/MaterialHits';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { selectProject, useProjectStore } from '../state/projectStore';
import { notifyUndoable } from '../ui/toastStore';
import { adoptVariant, isAdopted } from './adoptVariant';
import { insulationOf, measureName, variantMaterials } from './variantLabels';
import { VariantCarbon, VariantEffect, VariantInvestment } from './VariantFigures';

function SizeLine(props: { readonly variant: Variant }) {
  const { t } = useTranslation();
  const { insulation_m, U_after_W_m2K: U, reachesTarget } = props.variant;
  if (U === undefined) return null;
  return (
    <p className="text-xs text-slate-700">
      {insulation_m === undefined
        ? t('advisor.row.U', { U: fmtDec(U, 2) })
        : t('advisor.row.insulation', { cm: fmtInt(insulation_m * 100), U: fmtDec(U, 2) })}
      {!reachesTarget && <span className="block text-amber-800">{t('advisor.row.notTarget')}</span>}
    </p>
  );
}

/** One variant: what it is, what it saves and costs, its manufacturing CO₂, and "übernehmen". */
export function VariantRow(props: { readonly rec: Recommendation; readonly variant: Variant }) {
  const { t } = useTranslation();
  const { rec, variant } = props;
  const cat = useCatalogueStore(selectCatalogue);
  const project = useProjectStore(selectProject);
  const apply = useProjectStore((s) => s.apply);
  const name = measureName(rec, variant, t);
  const adopted = isAdopted(project, name);
  const materials = variantMaterials(variant.id, cat);
  const adopt = () => {
    apply((p) => adoptVariant(p, rec, variant, name));
    notifyUndoable(t('advisor.row.adoptedToast', { name }));
  };
  return (
    <li className="border-t border-slate-100 py-2" data-testid={`variant-${variant.id}`}>
      <p className="text-sm font-medium">
        {t(`advisor.variant.${variant.id}`)}
        {variant.ecological && (rec.kind === 'envelope' || rec.kind === 'windows') && <EcoBadge />}
      </p>
      {materials.length > 0 && (
        <p className="text-xs text-muted">
          {t('advisor.row.materials', { names: materials.join(' + ') })}
        </p>
      )}
      <SizeLine variant={variant} />
      <VariantEffect variant={variant} />
      <VariantInvestment variant={variant} />
      <VariantCarbon
        variant={variant}
        nameOf={(id) => cat.material(id)?.name_de ?? id}
        insulationMissing={
          variant.embodied?.missing.includes(insulationOf(variant.id) ?? '') ?? false
        }
      />
      <button
        type="button"
        className="mt-1 rounded border border-border px-2 py-0.5 text-xs hover:bg-surface disabled:text-muted"
        disabled={adopted}
        onClick={adopt}
      >
        {adopted ? t('advisor.row.adopted') : t('advisor.row.adopt')}
      </button>
    </li>
  );
}

import { VARIANT_TEMPLATES, type Recommendation, type Variant } from '@hf/advisor';
import type { Catalogue } from '@hf/materials-db';
import type { TFunction } from 'i18next';

/** Title of a recommendation ("Außenwand dämmen", "Fenster tauschen", ...). */
export const recommendationTitle = (rec: Recommendation, t: TFunction): string =>
  rec.kind === 'envelope'
    ? t(`advisor.rec.${rec.group ?? 'exteriorWall'}`)
    : t(`advisor.rec.${rec.kind}`);

/**
 * Name of the measure a variant becomes, e.g. "Außenwand dämmen: WDVS mit Holzfaser"; just the
 * variant when it is the only one (hydraulic balancing).
 */
export const measureName = (rec: Recommendation, v: Variant, t: TFunction): string =>
  rec.variants.length === 1
    ? t(`advisor.variant.${v.id}`)
    : `${recommendationTitle(rec, t)}: ${t(`advisor.variant.${v.id}`)}`;

/** Catalogue names of the layers an envelope variant adds (products by their data-sheet name). */
export function variantMaterials(id: string, cat: Catalogue): string[] {
  const tpl = VARIANT_TEMPLATES.find((x) => x.id === id);
  if (!tpl) return [];
  const ids = [tpl.insulation.materialId, ...tpl.finish.map((l) => l.materialId)];
  return ids.map((m) => cat.material(m)?.name_de ?? m);
}

/** Material id of an envelope variant's insulation layer. */
export const insulationOf = (id: string): string | undefined =>
  VARIANT_TEMPLATES.find((x) => x.id === id)?.insulation.materialId;

/**
 * Default air change at 50 Pa without a blower-door test, DIN V 18599-2:2018 Tabelle 4:
 * category II (new building planned airtight, no test) 4 1/h, category III (other existing
 * buildings) 6 1/h. Buildings from the EnEV era (2002 on) count as category II.
 */
export const N50_CATEGORY_PER_H = { II: 4, III: 6 } as const;

const ENEV_YEAR = 2002;

export function defaultN50_per_h(constructionYear: number | undefined): number {
  return constructionYear !== undefined && constructionYear >= ENEV_YEAR
    ? N50_CATEGORY_PER_H.II
    : N50_CATEGORY_PER_H.III;
}

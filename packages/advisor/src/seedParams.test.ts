import { parseCsv } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import costsCsv from '../seed/measure_costs.csv?raw';
import fundingCsv from '../seed/funding.csv?raw';
import limitsCsv from '../seed/geg_limits.csv?raw';
import { BEG_TARGETS, FUNDING, GMODG_LIMITS, VARIANT_COSTS } from './seedParams';
import { VARIANT_TEMPLATES } from './variantTemplates';

const byId = (csv: string) => new Map(parseCsv(csv).map((r) => [r['id'] ?? '', r]));
const limits = byId(limitsCsv);
const funding = byId(fundingCsv);
const costs = byId(costsCsv);

/** First "U <= x" or "Uw <= x" in a TMA text: the residential value. */
const tmaU = (text: string): number => Number(/Uw? <= ([\d.]+)/.exec(text)?.[1]);

describe('seed parameters match their CSV rows', () => {
  it('GModG limits', () => {
    for (const { value, rowId } of Object.values(GMODG_LIMITS)) {
      expect(Number(limits.get(rowId)?.['U_max_W_m2K']), rowId).toBe(value);
    }
  });

  it('BEG technical minimum requirements', () => {
    for (const [group, { value, rowId }] of Object.entries(BEG_TARGETS)) {
      const text = funding.get(rowId)?.['technical_minimum_requirements'] ?? '';
      // F06 lists walls first; the floor group is the basement ceiling ("Kellerdecken U <= 0.25").
      const expected =
        group === 'floor' ? Number(/Kellerdecken U <= ([\d.]+)/.exec(text)?.[1]) : tmaU(text);
      expect(expected, rowId).toBe(value);
    }
  });

  it('installed costs', () => {
    for (const [id, c] of Object.entries(VARIANT_COSTS)) {
      const row = costs.get(c.rowId);
      expect(row, id).toBeDefined();
      expect(row?.['unit'], id).toBe(c.unit);
      expect(Number(row?.['cost_min']), id).toBe(c.min_EUR);
      expect(Number(row?.['cost_max']), id).toBe(c.max_EUR);
      expect(Number(row?.['year_of_prices']), id).toBe(c.priceYear);
    }
  });

  it('funding rates and caps', () => {
    for (const [m, f] of Object.entries(FUNDING)) {
      const row = funding.get(f.rowId);
      expect(Number(row?.['funding_rate_pct']), m).toBe(f.rate_pct);
      expect(Number(row?.['eligible_cost_cap_EUR_first_unit_without_iSFP']), m).toBe(f.cap_EUR);
    }
  });

  it('every cost key is a known variant id', () => {
    const known = new Set([
      ...VARIANT_TEMPLATES.map((t) => t.id),
      'windows-triple-pvc',
      'windows-triple-wood',
      'heatpump-air-55',
      'heatpump-air-45',
      'hydraulic-balance',
    ]);
    for (const id of Object.keys(VARIANT_COSTS)) expect(known.has(id), id).toBe(true);
  });
});

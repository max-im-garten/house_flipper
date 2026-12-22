import { PANEL_RADIATOR_TYPES } from '@hf/model';
import { describe, expect, it } from 'vitest';
import {
  PANEL_RADIATOR_CATALOGUE,
  PANEL_RADIATOR_HEIGHTS_M,
  panelRadiatorRating,
} from './panelRadiatorCatalogue';

describe('panel radiator catalogue', () => {
  it('has every type at every height', () => {
    expect(PANEL_RADIATOR_CATALOGUE).toHaveLength(
      PANEL_RADIATOR_TYPES.length * PANEL_RADIATOR_HEIGHTS_M.length,
    );
  });

  it('grows with height and with the number of panels', () => {
    for (const type of PANEL_RADIATOR_TYPES) {
      const q = PANEL_RADIATOR_HEIGHTS_M.map((h) => panelRadiatorRating(type, h)?.q_n_W_m ?? 0);
      expect([...q].sort((a, b) => a - b)).toEqual(q);
    }
    for (const h of PANEL_RADIATOR_HEIGHTS_M) {
      const q = PANEL_RADIATOR_TYPES.map((type) => panelRadiatorRating(type, h)?.q_n_W_m ?? 0);
      expect([...q].sort((a, b) => a - b)).toEqual(q);
    }
  });

  it('interpolates between heights and has no rating outside', () => {
    expect(panelRadiatorRating('22', 0.55)?.q_n_W_m).toBeCloseTo(1225, 6);
    expect(panelRadiatorRating('22', 1.2)).toBeUndefined();
  });

  // Every value without a data-sheet source is listed here, so this list can only shrink.
  // To be fine-tuned by the user (see docs/STATUS.md).
  it('lists the unverified entries explicitly', () => {
    const unverified = PANEL_RADIATOR_CATALOGUE.filter((r) => r.unverified).map(
      (r) => `${r.panelType}/${Math.round(r.height_m * 1000)}`,
    );
    expect(unverified).toEqual(
      ['10', '11', '20', '21', '22', '33'].flatMap((t) =>
        ['300', '400', '500', '600', '900'].map((h) => `${t}/${h}`),
      ),
    );
    expect(PANEL_RADIATOR_CATALOGUE.every((r) => r.unverified || r.source)).toBe(true);
  });
});

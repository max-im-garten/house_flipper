import type { RoomUse } from '@hf/model';

/**
 * Standard design indoor temperatures [°C]. DIN EN 12831 Beiblatt 1:2008 Tabelle 2 /
 * DIN/TS 12831-1:2020: living, bedroom, kitchen, office 20; bathroom 24; heated secondary
 * rooms (hallway, storage, technical) 15.
 */
export const DESIGN_INDOOR_TEMP_C: Readonly<Record<RoomUse, number>> = {
  living: 20,
  bedroom: 20,
  kitchen: 20,
  bathroom: 24,
  hallway: 15,
  office: 20,
  storage: 15,
  technical: 15,
  other: 20,
};

/**
 * Default n50 [1/h] when not measured, by airtightness category.
 * DIN V 4108-6:2003 Tabelle D.3: 3.0 without airtightness test (window ventilation),
 * 2.0 with test (window ventilation), 1.5 with test and mechanical ventilation.
 */
export const DEFAULT_N50_PER_H = {
  withoutTest: 3.0,
  testedWindowVentilation: 2.0,
  testedMechanicalVentilation: 1.5,
} as const;

/** Default minimum hygienic air change n_min = 0.5 1/h, residential. DIN EN 12831 Beiblatt 1:2008 / DIN/TS 12831-1:2020 (table number to be verified). */
export const DEFAULT_MIN_AIR_CHANGE_PER_H = 0.5;

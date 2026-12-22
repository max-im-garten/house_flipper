import {
  analyseBuilding,
  elementMetrics,
  type ElementMetrics,
  type EnergyAnalysis,
} from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import {
  elementColour,
  rampColour,
  SCALES,
  type OverlayMetric,
  type RampScale,
} from './metricScales';

/** Colours and values of the overlay for the whole building. */
export interface OverlayData {
  readonly metric: OverlayMetric;
  /** Element key (see `elementRefKey`) → colour; elements without a value are absent. */
  readonly elementColours: ReadonlyMap<string, string>;
  /** `${storeyId}:${roomKey}` → colour (room heat load only). */
  readonly roomColours: ReadonlyMap<string, string>;
  readonly metrics: ReadonlyMap<string, ElementMetrics>;
  /** `${storeyId}:${roomKey}` → design heat load per floor area [W/m²]. */
  readonly roomLoads_W_m2: ReadonlyMap<string, number>;
}

export const NO_OVERLAY: OverlayData = {
  metric: 'none',
  elementColours: new Map(),
  roomColours: new Map(),
  metrics: new Map(),
  roomLoads_W_m2: new Map(),
};

function roomLoads(analysis: EnergyAnalysis): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of analysis.heatLoad?.rooms ?? [])
    if (r.floorArea_m2 > 0) out.set(`${r.storeyId}:${r.roomKey}`, r.phi_HL_W / r.floorArea_m2);
  return out;
}

/** Overlay colours for a metric from the per-element metrics of the energy analysis. */
export function overlayData(
  metric: Exclude<OverlayMetric, 'roomTemp'>,
  project: Project,
  catalogue: Catalogue,
  analysis: EnergyAnalysis = analyseBuilding(project, catalogue),
): OverlayData {
  if (metric === 'none') return NO_OVERLAY;
  const metrics = elementMetrics(project, catalogue, analysis);
  const loads = roomLoads(analysis);
  const elementColours = new Map<string, string>();
  const roomColours = new Map<string, string>();
  if (metric === 'roomLoad') {
    for (const [key, q] of loads) roomColours.set(key, rampColour(SCALES.roomLoad as RampScale, q));
  } else {
    for (const [key, m] of metrics) {
      const colour = elementColour(metric, m);
      if (colour) elementColours.set(key, colour);
    }
  }
  return { metric, elementColours, roomColours, metrics, roomLoads_W_m2: loads };
}

/**
 * Room colours from the latest simulation at the chosen hour ("Verlauf" tab). Room ids of the
 * simulation are `${storeyId}:${roomKey}`, the same keys as the plan's room fills.
 */
export function roomTempOverlay(
  rooms: readonly { readonly id: string }[],
  roomTemp_C: readonly Float32Array[],
  hour: number,
): OverlayData {
  const roomColours = new Map<string, string>();
  rooms.forEach((r, i) => {
    const theta = roomTemp_C[i]?.[hour];
    if (theta !== undefined) roomColours.set(r.id, rampColour(SCALES.roomTemp as RampScale, theta));
  });
  return { ...NO_OVERLAY, metric: 'roomTemp', roomColours };
}

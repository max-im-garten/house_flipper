import { insertLayer, moveLayer, removeLayer } from './constructionOps';
import type { Construction, Layer } from './constructionTypes';
import type { Wall } from './types';

/** Layers plus the position of the reference line, in half-layer steps (see `Construction`). */
export interface LayerStack {
  readonly layers: readonly Layer[];
  readonly referenceIndex: number;
}

const isWall = (c: Construction) => c.kind === 'exteriorWall' || c.kind === 'interiorWall';

/**
 * Default reference line: exterior walls on the inner face (so drawn lengths are inside
 * dimensions), interior walls in the middle of their thickest layer (the core).
 */
export function defaultReferenceIndex(c: Pick<Construction, 'kind' | 'layers'>): number {
  if (c.kind !== 'interiorWall' || c.layers.length === 0) return 0;
  let core = 0;
  c.layers.forEach((l, i) => {
    if (l.thickness_m > (c.layers[core]?.thickness_m ?? 0)) core = i;
  });
  return core + 0.5;
}

const clampIndex = (r: number, n: number) => Math.min(Math.max(Math.round(r * 2) / 2, 0), n);

export function referenceIndexOf(c: Construction): number {
  return clampIndex(c.referenceIndex ?? defaultReferenceIndex(c), c.layers.length);
}

export const stackOf = (c: Construction): LayerStack => ({
  layers: c.layers,
  referenceIndex: referenceIndexOf(c),
});

/** Thickness on side A (towards the first layer) and side B of the reference line. */
export function sideWidths(stack: LayerStack): { readonly a_m: number; readonly b_m: number } {
  let a_m = 0;
  let total_m = 0;
  stack.layers.forEach((l, i) => {
    total_m += l.thickness_m;
    if (i + 1 <= stack.referenceIndex) a_m += l.thickness_m;
    else if (i + 0.5 === stack.referenceIndex) a_m += l.thickness_m / 2;
  });
  return { a_m, b_m: total_m - a_m };
}

/** Inserts a layer at `index`; the reference line keeps its place relative to the other layers. */
export function stackInsert(s: LayerStack, index: number, layer: Layer): LayerStack {
  return {
    layers: insertLayer(s.layers, index, layer),
    referenceIndex: index < s.referenceIndex ? s.referenceIndex + 1 : s.referenceIndex,
  };
}

export function stackRemove(s: LayerStack, index: number): LayerStack {
  const r = s.referenceIndex;
  const referenceIndex = r > index + 0.5 ? r - 1 : r === index + 0.5 ? index : r;
  return { layers: removeLayer(s.layers, index), referenceIndex };
}

/**
 * Moves a layer one step up or down. A layer next to the reference line crosses the line
 * instead of swapping with the neighbour; a line in the middle of a layer moves with that layer.
 */
export function stackMove(s: LayerStack, from: number, to: number): LayerStack {
  const r = s.referenceIndex;
  if (to === from + 1 && r === from + 1) return { layers: s.layers, referenceIndex: from };
  if (to === from - 1 && r === from) return { layers: s.layers, referenceIndex: from + 1 };
  const layers = moveLayer(s.layers, from, to);
  if (r === from + 0.5) return { layers, referenceIndex: to + 0.5 };
  if (r === to + 0.5) return { layers, referenceIndex: from + 0.5 };
  return { layers, referenceIndex: r };
}

/** Moves the reference line by half a layer (delta ±0.5), clamped to the stack. */
export const moveReference = (s: LayerStack, delta: number): LayerStack => ({
  layers: s.layers,
  referenceIndex: clampIndex(s.referenceIndex + delta, s.layers.length),
});

export const hasReferenceLine = isWall;

/** Width of the wall left of its drawn line (start → end); centred without layout data. */
export const wallLeft_m = (w: Wall): number => w.left_m ?? w.thickness_m / 2;
export const wallRight_m = (w: Wall): number => w.thickness_m - wallLeft_m(w);

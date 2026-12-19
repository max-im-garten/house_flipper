import type { MaterialCategory } from '@hf/materials-db';

/** Fill colour per material category; drawn pale behind the curves. */
export const LAYER_COLOURS: Readonly<Record<MaterialCategory, string>> = {
  masonry: '#c2410c',
  insulation: '#facc15',
  concrete: '#9ca3af',
  'mortar-plaster': '#d6d3d1',
  screed: '#a8a29e',
  gypsum: '#e7e5e4',
  membrane: '#2563eb',
  'wood-based-board': '#d97706',
  metal: '#475569',
  'natural-stone': '#78716c',
  roofing: '#7f1d1d',
  flooring: '#a16207',
  timber: '#b45309',
  soil: '#854d0e',
  glass: '#67e8f9',
  'air-layer': '#ffffff',
};

/** Opacity of the layer bands, so the curves on top stay readable. */
export const LAYER_OPACITY = 0.28;

export const UNKNOWN_LAYER_COLOUR = '#f87171';

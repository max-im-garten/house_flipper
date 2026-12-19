import type { Catalogue, MaterialCategory } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import type { GlaserResult } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { fmt } from './format';

const COLOURS: Readonly<Record<MaterialCategory, string>> = {
  masonry: '#c2410c',
  insulation: '#fde047',
  concrete: '#9ca3af',
  'mortar-plaster': '#e7e5e4',
  screed: '#d6d3d1',
  gypsum: '#f5f5f4',
  membrane: '#2563eb',
  'wood-based-board': '#d97706',
  metal: '#475569',
  'natural-stone': '#78716c',
  roofing: '#7f1d1d',
  flooring: '#a16207',
  timber: '#b45309',
  soil: '#854d0e',
  glass: '#a5f3fc',
  'air-layer': '#ffffff',
};

const W = 260;
const H = 90;
const MIN_LAYER_PX = 2;
/** Temperature axis of the overlay: −10 … +25 °C. */
const T_MIN = -10;
const T_MAX = 25;

/** Layer widths in px, proportional to thickness with a minimum for foils. */
function layerWidths(layers: readonly Layer[]): number[] {
  const total = layers.reduce((s, l) => s + l.thickness_m, 0) || 1;
  const raw = layers.map((l) => Math.max(MIN_LAYER_PX, (l.thickness_m / total) * W));
  const scale = W / raw.reduce((s, w) => s + w, 0);
  return raw.map((w) => w * scale);
}

const yOf = (theta: number) => H - ((theta - T_MIN) / (T_MAX - T_MIN)) * H;

/** Cross-section of the layers (inside left) with the winter temperature profile. */
export function CrossSection(props: {
  readonly layers: readonly Layer[];
  readonly catalogue: Catalogue;
  readonly glaser: GlaserResult | undefined;
}) {
  const { t } = useTranslation();
  const widths = layerWidths(props.layers);
  const xs = widths.reduce<number[]>((acc, w) => [...acc, (acc[acc.length - 1] ?? 0) + w], [0]);
  const temps = props.glaser?.interfaces;
  return (
    <figure className="mb-3" data-testid="cross-section">
      <figcaption className="mb-1 flex justify-between text-xs text-slate-500">
        <span>{t('construction.inside')}</span>
        <span>{t('construction.sectionTitle')}</span>
        <span>{t('construction.outside')}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded border border-slate-300">
        {props.layers.map((l, i) => {
          const m = props.catalogue.material(l.materialId);
          return (
            <rect
              key={i}
              x={xs[i]}
              y={0}
              width={widths[i]}
              height={H}
              fill={m ? COLOURS[m.category] : '#fecaca'}
              stroke="#64748b"
              strokeWidth={0.5}
              strokeDasharray={l.inhomogeneous ? '3 2' : undefined}
            >
              <title>{m?.name_de ?? l.materialId}</title>
            </rect>
          );
        })}
        {temps && (
          <polyline
            points={temps.map((f, i) => `${xs[i] ?? 0},${yOf(f.theta_C)}`).join(' ')}
            fill="none"
            stroke="#dc2626"
            strokeWidth={1.5}
          />
        )}
        {temps && temps[0] && (
          <text x={2} y={yOf(temps[0].theta_C) - 3} fontSize={9} fill="#dc2626">
            {fmt(temps[0].theta_C, 1)} °C
          </text>
        )}
      </svg>
    </figure>
  );
}

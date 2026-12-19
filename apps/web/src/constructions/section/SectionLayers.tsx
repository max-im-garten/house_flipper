import type { Catalogue } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import { LAYER_COLOURS, LAYER_OPACITY, UNKNOWN_LAYER_COLOUR } from './layerColours';
import { CHART } from './sectionScale';

/** Pale layer bands between the boundary positions `xs` (length = layers + 1). */
export function SectionLayers(props: {
  readonly layers: readonly Layer[];
  readonly xs: readonly number[];
  readonly catalogue: Catalogue;
}) {
  return (
    <g>
      {props.layers.map((l, i) => {
        const m = props.catalogue.material(l.materialId);
        const x = props.xs[i] ?? 0;
        const next = props.xs[i + 1] ?? x;
        return (
          <rect
            key={i}
            x={x}
            y={CHART.y0}
            width={next - x}
            height={CHART.y1 - CHART.y0}
            fill={m ? LAYER_COLOURS[m.category] : UNKNOWN_LAYER_COLOUR}
            fillOpacity={LAYER_OPACITY}
            stroke="#94a3b8"
            strokeWidth={0.5}
            strokeDasharray={l.inhomogeneous ? '3 2' : undefined}
          >
            <title>{m?.name_de ?? l.materialId}</title>
          </rect>
        );
      })}
    </g>
  );
}

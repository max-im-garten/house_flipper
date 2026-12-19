import type { CondensationPlane } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { fmt } from '../format';
import { CHART } from './sectionScale';

/** Marks the layer boundaries where condensate forms in winter: a vertical line and a dot. */
export function CondensationMarks(props: {
  readonly planes: readonly CondensationPlane[];
  readonly xs: readonly number[];
  readonly y: (interfaceIndex: number) => number;
}) {
  const { t } = useTranslation();
  return (
    <g data-testid="condensation-marks">
      {props.planes.map((p) => {
        const x = props.xs[p.interfaceIndex] ?? 0;
        return (
          <g key={p.interfaceIndex}>
            <line
              x1={x}
              x2={x}
              y1={CHART.y0}
              y2={CHART.y1}
              stroke="#e11d48"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={x} cy={props.y(p.interfaceIndex)} r={3.5} fill="#e11d48">
              <title>
                {t('construction.section.condensateAt', {
                  amount: fmt(p.condensate_kg_m2 * 1000, 0),
                })}
              </title>
            </circle>
          </g>
        );
      })}
    </g>
  );
}

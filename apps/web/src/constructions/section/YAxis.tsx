import { CHART } from './sectionScale';

/** Horizontal grid lines with tick labels on the left. */
export function YAxis(props: {
  readonly values: readonly number[];
  readonly y: (v: number) => number;
  readonly format: (v: number) => string;
}) {
  return (
    <g fontSize={8} fill="#64748b">
      {props.values.map((v) => (
        <g key={v}>
          <line
            x1={CHART.x0}
            x2={CHART.x1}
            y1={props.y(v)}
            y2={props.y(v)}
            stroke="#cbd5e1"
            strokeWidth={0.5}
          />
          <text x={CHART.x0 - 3} y={props.y(v) + 3} textAnchor="end">
            {props.format(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

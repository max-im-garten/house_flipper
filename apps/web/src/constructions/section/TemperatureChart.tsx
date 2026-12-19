import type { Catalogue } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import { dewPoint_C, type GlaserResult } from '@hf/physics';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { fmt } from '../format';
import { CondensationMarks } from './CondensationMarks';
import { SectionLayers } from './SectionLayers';
import {
  boundaryXs,
  CHART,
  linear,
  stopOffset,
  TEMPERATURE_AXIS as AXIS,
  TEMPERATURE_STOPS,
  ticks,
} from './sectionScale';
import { YAxis } from './YAxis';

const yOf = linear(AXIS.min, AXIS.max, CHART.y1, CHART.y0);
const polyline = (xs: readonly number[], values: readonly number[]) =>
  values.map((v, i) => `${xs[i] ?? 0},${yOf(v)}`).join(' ');

/** Gradient that colours a stroke by its height, i.e. by temperature: warm red to cold blue. */
function TemperatureGradient({ id }: { readonly id: string }) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={0}
      x2={0}
      y1={yOf(AXIS.max)}
      y2={yOf(AXIS.min)}
    >
      {TEMPERATURE_STOPS.map((s) => (
        <stop
          key={s.theta_C}
          offset={stopOffset(s.theta_C, AXIS.min, AXIS.max)}
          stopColor={s.colour}
        />
      ))}
    </linearGradient>
  );
}

/**
 * Layers over their real thickness with the winter temperature (coloured by temperature) and
 * the dew point at every layer boundary. Where they meet, water vapour condenses.
 */
export function TemperatureChart(props: {
  readonly layers: readonly Layer[];
  readonly catalogue: Catalogue;
  readonly glaser: GlaserResult;
}) {
  const { t } = useTranslation();
  const gradientId = useId();
  const xs = boundaryXs(props.layers.map((l) => l.thickness_m));
  const temps = props.glaser.interfaces.map((f) => f.theta_C);
  const dews = props.glaser.p_Pa.map(dewPoint_C);
  return (
    <svg
      role="img"
      aria-label={t('section.temperatureLabel')}
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className="w-full"
      data-testid="temperature-chart"
    >
      <defs>
        <TemperatureGradient id={gradientId} />
      </defs>
      <SectionLayers layers={props.layers} xs={xs} catalogue={props.catalogue} />
      <YAxis values={ticks(AXIS.min, AXIS.max, AXIS.step)} y={yOf} format={(v) => `${v}\u00A0°C`} />
      <polyline
        points={polyline(xs, dews)}
        fill="none"
        stroke="#0f766e"
        strokeWidth={1.2}
        strokeDasharray="4 2"
      />
      <polyline
        points={polyline(xs, temps)}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={2.2}
      />
      <CondensationMarks planes={props.glaser.planes} xs={xs} y={(i) => yOf(temps[i] ?? 0)} />
      {temps.map((theta, i) => (
        <circle key={i} cx={xs[i]} cy={yOf(theta)} r={4} fill="transparent">
          <title>
            {t('construction.section.boundaryTitle', {
              theta: fmt(theta, 1),
              dew: fmt(dews[i] ?? 0, 1),
            })}
          </title>
        </circle>
      ))}
      <SurfaceLabels xs={xs} temps={temps} />
    </svg>
  );
}

/** Inner and outer surface temperatures next to the curve's ends. */
function SurfaceLabels(props: {
  readonly xs: readonly number[];
  readonly temps: readonly number[];
}) {
  const first = props.temps[0];
  const last = props.temps[props.temps.length - 1];
  return (
    <g fontSize={9} fontWeight={600}>
      {first !== undefined && (
        <text
          x={CHART.x0 + 2}
          y={yOf(first) - 4}
          fill="#dc2626"
          data-testid="surface-temperature-inside"
        >
          {fmt(first, 1)} °C
        </text>
      )}
      {last !== undefined && (
        <text x={CHART.x1 - 2} y={yOf(last) - 4} fill="#2563eb" textAnchor="end">
          {fmt(last, 1)} °C
        </text>
      )}
    </g>
  );
}

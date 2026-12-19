import type { Catalogue } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import type { GlaserResult } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { fmt } from '../format';
import { CondensationMarks } from './CondensationMarks';
import { SectionLayers } from './SectionLayers';
import { boundaryXs, CHART, linear, niceMax, ticks } from './sectionScale';
import { YAxis } from './YAxis';

const PRESSURE_STEP_PA = 500;

/**
 * The Glaser diagram of DIN 4108-3 Annex A for the winter period: layers drawn by their
 * vapour diffusion resistance sd, saturation pressure p_sat and the actual vapour pressure p.
 * Where p touches p_sat, water vapour condenses.
 */
export function GlaserChart(props: {
  readonly layers: readonly Layer[];
  readonly catalogue: Catalogue;
  readonly glaser: GlaserResult;
}) {
  const { t } = useTranslation();
  const ifs = props.glaser.interfaces;
  const sdSteps = ifs.slice(1).map((f, i) => f.sd_m - (ifs[i]?.sd_m ?? 0));
  const xs = boundaryXs(sdSteps);
  const pMax = niceMax(
    Math.max(...ifs.map((f) => f.pSat_Pa), ...props.glaser.p_Pa),
    PRESSURE_STEP_PA,
  );
  const y = linear(0, pMax, CHART.y1, CHART.y0);
  const line = (values: readonly number[]) =>
    values.map((v, i) => `${xs[i] ?? 0},${y(v)}`).join(' ');
  const pSat = ifs.map((f) => f.pSat_Pa);
  return (
    <svg
      role="img"
      aria-label={t('section.glaserLabel')}
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className="w-full"
      data-testid="glaser-chart"
    >
      <SectionLayers layers={props.layers} xs={xs} catalogue={props.catalogue} />
      <YAxis values={ticks(0, pMax, PRESSURE_STEP_PA)} y={y} format={(v) => `${v}`} />
      <polyline points={line(pSat)} fill="none" stroke="#dc2626" strokeWidth={1.8} />
      <polyline
        points={line(props.glaser.p_Pa)}
        fill="none"
        stroke="#2563eb"
        strokeWidth={1.8}
        strokeDasharray="4 2"
      />
      <CondensationMarks planes={props.glaser.planes} xs={xs} y={(i) => y(pSat[i] ?? 0)} />
      {ifs.map((f, i) => (
        <circle key={i} cx={xs[i]} cy={y(f.pSat_Pa)} r={4} fill="transparent">
          <title>
            {t('construction.section.glaserBoundaryTitle', {
              sd: fmt(f.sd_m, 2),
              pSat: fmt(f.pSat_Pa, 0),
              p: fmt(props.glaser.p_Pa[i] ?? 0, 0),
            })}
          </title>
        </circle>
      ))}
      <text x={CHART.x0} y={CHART.height - 4} fontSize={8} fill="#64748b">
        {t('construction.section.pressureAxis')}
      </text>
      <text x={CHART.x1} y={CHART.height - 4} fontSize={8} fill="#64748b" textAnchor="end">
        {t('construction.section.sdAxis', { sd: fmt(ifs[ifs.length - 1]?.sd_m ?? 0, 2) })}
      </text>
    </svg>
  );
}

import type { ElementMetrics } from '@hf/energy';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { RoomTempTime } from './RoomTempTime';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { useUiStore } from '../state/uiStore';
import {
  condensateStatus,
  NEUTRAL,
  RAMP,
  rampPosition,
  SCALES,
  STATUS,
  type OverlayMetric,
  type RampScale,
  type Status,
} from './metricScales';
import type { OverlayData } from './overlayData';

function Swatch({ colour, label }: { readonly colour: string; readonly label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span
        className="inline-block h-3 w-3 rounded-sm border border-slate-300"
        style={{ background: colour }}
      />
      {label}
    </span>
  );
}

function RampBar({ scale }: { readonly scale: RampScale }) {
  const num = (n: number) => (n < 1 ? fmtDec(n, 1) : fmtDec(n, n % 1 === 0 ? 0 : 1));
  return (
    <div className="mb-1">
      <div className="flex h-3 overflow-hidden rounded-sm">
        {RAMP.map((c) => (
          <span key={c} className="flex-1" style={{ background: c }} />
        ))}
      </div>
      <div className="relative h-4 text-[10px] text-slate-600">
        {scale.ticks.map((v) => (
          <span
            key={v}
            className="absolute -translate-x-1/2"
            style={{ left: `${rampPosition(scale, v) * 100}%` }}
          >
            {num(v)}
          </span>
        ))}
      </div>
      <span className="text-[10px] text-muted">{scale.unit}</span>
    </div>
  );
}

/** Value of the hovered element in the overlay's metric. */
function readout(metric: OverlayMetric, m: ElementMetrics, t: TFunction): string {
  switch (metric) {
    case 'U':
      return `U = ${fmtDec(m.U_W_m2K, 2)}\u00A0W/(m²K)`;
    case 'q':
      return m.q_W_m2 === undefined ? '–' : `q = ${fmtInt(m.q_W_m2)}\u00A0W/m²`;
    case 'surfaceTemp':
      return m.theta_si_C === undefined || m.fRsi === undefined
        ? '–'
        : `θsi = ${fmtDec(m.theta_si_C, 1)}\u00A0°C · fRsi = ${fmtDec(m.fRsi, 2)}`;
    case 'condensate':
      return m.glaserVerdict === undefined
        ? '–'
        : t(`overlay.status.${condensateStatus(m.glaserVerdict)}`);
    default:
      return '';
  }
}

/** Legend of the active overlay: colour scale, special colours and the hovered element's value. */
export function OverlayLegend({ data }: { readonly data: OverlayData }) {
  const { t } = useTranslation();
  const hovered = useUiStore((s) => s.hoveredElement);
  const metric = data.metric;
  if (metric === 'none') return null;
  const scale = SCALES[metric];
  const hoveredMetrics = hovered ? data.metrics.get(hovered) : undefined;
  return (
    <div className="mt-2 w-52 text-xs" data-testid="overlay-legend">
      {scale.kind === 'ramp' ? (
        <RampBar scale={scale} />
      ) : (
        <div className="mb-1 flex flex-col gap-0.5">
          {scale.statuses.map((s: Status) => (
            <Swatch key={s} colour={STATUS[s]} label={t(`overlay.status.${s}`)} />
          ))}
        </div>
      )}
      {metric === 'surfaceTemp' && <Swatch colour={STATUS.critical} label={t('overlay.mould')} />}
      <Swatch colour={NEUTRAL} label={t('overlay.notApplicable')} />
      {metric === 'roomTemp' && <RoomTempTime />}
      {metric === 'roomLoad' && (
        <p className="mt-1 text-muted">
          {data.roomColours.size > 0 ? t('overlay.planOnly') : t('energy.rooms.needsPostcode')}
        </p>
      )}
      {hoveredMetrics && (
        <p className="mt-1 font-semibold" data-testid="overlay-readout">
          {readout(metric, hoveredMetrics, t)}
        </p>
      )}
    </div>
  );
}

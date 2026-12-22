import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDec } from '../energy/energyFormat';
import type { SimulationView } from './runScenario';
import { timeLabel } from './timeLabel';

const W = 320;
const H = 150;
const PAD = { left: 30, right: 8, top: 8, bottom: 18 };
/** Focus + context: the chosen room in categorical slot 1, the outdoor air neutral, others faint. */
const FOCUS = '#257de0';
const OUTDOOR = '#64748b';
const CONTEXT = '#cbd5e1';

/** Polyline points of a series, thinned to at most ~2 points per pixel. */
function path(values: Float32Array, x: (h: number) => number, y: (v: number) => number): string {
  const step = Math.max(1, Math.floor(values.length / (2 * (W - PAD.left - PAD.right))));
  const pts: string[] = [];
  for (let h = 0; h < values.length; h += step)
    pts.push(`${x(h).toFixed(1)},${y(values[h] ?? 0).toFixed(1)}`);
  return pts.join(' ');
}

function range(view: SimulationView): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of [...view.result.roomTemp_C, view.result.outdoor_C])
    for (const v of s) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  return [Math.floor(lo / 5) * 5, Math.ceil(hi / 5) * 5];
}

function ChartLegend({ roomName }: { readonly roomName: string }) {
  const { t } = useTranslation();
  const item = (colour: string, label: string) => (
    <span className="flex items-center gap-1">
      <span aria-hidden className="inline-block h-0.5 w-4" style={{ background: colour }} />
      {label}
    </span>
  );
  return (
    <figcaption className="mb-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
      <span className="font-semibold text-slate-900">{t('sim.chart.title')}</span>
      {item(FOCUS, roomName)}
      {item(OUTDOOR, t('sim.outdoor'))}
      {item(CONTEXT, t('sim.chart.others'))}
    </figcaption>
  );
}

function GridLines(props: {
  readonly ticks: readonly number[];
  readonly y: (v: number) => number;
}) {
  return props.ticks.map((v) => (
    <g key={v}>
      <line
        x1={PAD.left}
        x2={W - PAD.right}
        y1={props.y(v)}
        y2={props.y(v)}
        stroke="#e2e8f0"
        strokeWidth={1}
      />
      <text x={PAD.left - 4} y={props.y(v) + 3} textAnchor="end" fontSize={9} fill="#475569">
        {v}
      </text>
    </g>
  ));
}

function Tooltip(props: {
  readonly view: SimulationView;
  readonly hour: number;
  readonly focus: number;
  readonly roomName: string;
}) {
  const { t } = useTranslation();
  const r = props.view.result;
  const h = props.hour;
  return (
    <p className="text-xs tabular-nums text-slate-800" data-testid="sim-chart-tooltip">
      {timeLabel(h, props.view.spec.kind, t)} · {props.roomName}{' '}
      {fmtDec(r.roomTemp_C[props.focus]?.[h] ?? 0, 1)}
      {'\u00A0'}°C · {t('sim.outdoor')} {fmtDec(r.outdoor_C[h] ?? 0, 1)}
      {'\u00A0'}°C
    </p>
  );
}

function Series(props: {
  readonly view: SimulationView;
  readonly focus: number;
  readonly x: (h: number) => number;
  readonly y: (v: number) => number;
}) {
  const r = props.view.result;
  const line = (s: Float32Array) => path(s, props.x, props.y);
  const focused = r.roomTemp_C[props.focus];
  return (
    <>
      {r.roomTemp_C.map((s, i) =>
        i === props.focus ? null : (
          <polyline key={i} points={line(s)} fill="none" stroke={CONTEXT} strokeWidth={1} />
        ),
      )}
      <polyline
        points={line(r.outdoor_C)}
        fill="none"
        stroke={OUTDOOR}
        strokeWidth={1.5}
        strokeDasharray="3 2"
      />
      {focused && (
        <polyline
          points={line(focused)}
          fill="none"
          stroke={FOCUS}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
    </>
  );
}

function TimeAxis({ view }: { readonly view: SimulationView }) {
  const { t } = useTranslation();
  return (
    <>
      <text x={PAD.left} y={H - 4} fontSize={9} fill="#475569">
        °C · {timeLabel(0, view.spec.kind, t)}
      </text>
      <text x={W - PAD.right} y={H - 4} textAnchor="end" fontSize={9} fill="#475569">
        {timeLabel(view.result.hours - 1, view.spec.kind, t)}
      </text>
    </>
  );
}

/** Room temperatures over time with a marker at the slider time; click sets the time. */
export function RoomTempChart(props: {
  readonly view: SimulationView;
  readonly roomId: string | undefined;
  readonly hour: number;
  readonly onHour: (h: number) => void;
}) {
  const { t } = useTranslation();
  const { view, hour } = props;
  const r = view.result;
  const [lo, hi] = range(view);
  const x = (h: number) => PAD.left + (h / Math.max(1, r.hours - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((hi - v) / Math.max(1, hi - lo)) * (H - PAD.top - PAD.bottom);
  const focus = view.rooms.findIndex((room) => room.id === props.roomId);
  const room = view.rooms[focus];
  const roomName = room ? (room.name ?? t(`roomUse.${room.use}`)) : '';
  const [hover, setHover] = useState<number | undefined>();
  const hourAt = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const f = (px - PAD.left) / (W - PAD.left - PAD.right);
    return Math.round(Math.min(1, Math.max(0, f)) * (r.hours - 1));
  };
  const ticks = Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5).filter(
    (_, i, a) => a.length < 7 || i % 2 === 0,
  );
  const shown = hover ?? hour;
  return (
    <figure className="mb-3" data-testid="sim-chart">
      <ChartLegend roomName={roomName} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full cursor-crosshair touch-none"
        role="img"
        aria-label={t('sim.chart.label', { room: roomName })}
        onPointerMove={(e) => setHover(hourAt(e))}
        onPointerLeave={() => setHover(undefined)}
        onClick={(e) => props.onHour(hourAt(e))}
      >
        <GridLines ticks={ticks} y={y} />
        <Series view={view} focus={focus} x={x} y={y} />
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={PAD.top}
          y2={H - PAD.bottom}
          stroke="#1e293b"
          strokeWidth={1}
        />
        <TimeAxis view={view} />
      </svg>
      {hover !== undefined && (
        <Tooltip view={view} hour={hover} focus={focus} roomName={roomName} />
      )}
    </figure>
  );
}

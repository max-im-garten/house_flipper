import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { fmtDec } from '../energy/energyFormat';
import { SelectField } from '../energy/energyFields';
import { profileData, type ProfileData } from './profileData';
import type { SimulationView } from './runScenario';

const W = 320;
const H = 140;
const PAD = { left: 30, right: 30, top: 8, bottom: 16 };
const LINE = '#257de0';
const BAND = '#cce3fd';
const DEW = '#b45309';

function elementLabel(view: SimulationView, i: number, t: TFunction): string {
  const e = view.elements[i];
  if (!e) return '';
  const other = view.rooms.find((r) => r.id === e.far);
  const far = other
    ? t('sim.profile.far.room', { room: other.name ?? t(`roomUse.${other.use}`) })
    : t(`sim.profile.far.${e.far}`);
  return t('sim.profile.label', {
    kind: t(`sim.profile.kind.${e.kind}`),
    far,
    area: `${fmtDec(e.area_m2, 1)}\u00A0m²`,
  });
}

function Plot({ p, label }: { readonly p: ProfileData; readonly label: string }) {
  const { t } = useTranslation();
  const all = [...p.min_C, ...p.max_C, p.inside_C, p.outside_C, p.dewPoint_C];
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const x = (m: number) => PAD.left + (m / p.thickness_m) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((hi - v) / Math.max(1, hi - lo)) * (H - PAD.top - PAD.bottom);
  const band = [
    ...p.nodes.map((n, j) => `${x(n.x_m)},${y(p.max_C[j] ?? 0)}`),
    ...[...p.nodes]
      .reverse()
      .map((n, j) => `${x(n.x_m)},${y(p.min_C[p.nodes.length - 1 - j] ?? 0)}`),
  ].join(' ');
  const line = [
    `${PAD.left - 22},${y(p.inside_C)}`,
    ...p.nodes.map((n) => `${x(n.x_m)},${y(n.theta_C)}`),
    `${W - PAD.right + 22},${y(p.outside_C)}`,
  ].join(' ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={t('sim.profile.chartLabel', { element: label })}
    >
      <rect
        x={x(0)}
        y={PAD.top}
        width={x(p.thickness_m) - x(0)}
        height={H - PAD.top - PAD.bottom}
        fill="#f1f5f9"
      />
      {[lo, (lo + hi) / 2, hi].map((v) => (
        <text key={v} x={x(0) - 4} y={y(v) + 3} textAnchor="end" fontSize={9} fill="#475569">
          {v}
        </text>
      ))}
      <polygon points={band} fill={BAND} />
      <line
        x1={PAD.left - 22}
        x2={W - PAD.right + 22}
        y1={y(p.dewPoint_C)}
        y2={y(p.dewPoint_C)}
        stroke={DEW}
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <polyline points={line} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
      <text x={PAD.left - 22} y={H - 4} fontSize={9} fill="#475569">
        {t('sim.profile.inside')}
      </text>
      <text x={W - PAD.right + 22} y={H - 4} textAnchor="end" fontSize={9} fill="#475569">
        {t('sim.profile.outside')}
      </text>
    </svg>
  );
}

/** Temperature profile through one element of the chosen room at the slider time. */
export function ElementProfile(props: {
  readonly view: SimulationView;
  readonly roomId: string | undefined;
  readonly hour: number;
  readonly elementIndex: number | undefined;
  readonly onElement: (i: number) => void;
}) {
  const { t } = useTranslation();
  const { view } = props;
  const options = view.elements.flatMap((e, i) =>
    e.roomId === props.roomId && e.depths_m.length > 0 ? [String(i)] : [],
  );
  const chosen =
    props.elementIndex !== undefined && options.includes(String(props.elementIndex))
      ? props.elementIndex
      : Number(options[0] ?? -1);
  const p = profileData(view, chosen, props.hour);
  return (
    <section className="mb-3" data-testid="sim-profile">
      <h3 className="mb-1 text-xs font-semibold text-slate-900">{t('sim.profile.title')}</h3>
      {options.length === 0 || !p ? (
        <p className="text-xs text-muted">{t('sim.profile.none')}</p>
      ) : (
        <>
          <SelectField
            label={t('sim.profile.element')}
            value={String(chosen)}
            options={options}
            optionLabel={(k) => elementLabel(view, Number(k), t)}
            testId="sim-profile-element"
            onChange={(k) => props.onElement(Number(k))}
          />
          <Plot p={p} label={elementLabel(view, chosen, t)} />
          <p className="flex flex-wrap gap-x-3 text-xs text-muted">
            <span className="flex items-center gap-1">
              <span aria-hidden className="inline-block h-2 w-4" style={{ background: BAND }} />
              {t('sim.profile.range')}
            </span>
            <span className="flex items-center gap-1" data-testid="sim-profile-dew">
              <span
                aria-hidden
                className="inline-block h-0 w-4 border-t border-dashed"
                style={{ borderColor: DEW }}
              />
              {t('sim.profile.dewPoint', { theta: `${fmtDec(p.dewPoint_C, 1)}\u00A0°C` })}
            </span>
          </p>
        </>
      )}
    </section>
  );
}

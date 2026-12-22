import type { HeatLoadResult } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { selectProject, useProjectStore } from '../state/projectStore';
import { COVERAGE_TONE_CLASS, coverageText } from './coverageText';
import { fmtDec, fmtInt } from './energyFormat';

function CoverageCell({ room }: { readonly room: HeatLoadResult['rooms'][number] }) {
  const { t } = useTranslation();
  const c = coverageText(room, t);
  return (
    <td
      className={`text-right ${COVERAGE_TONE_CLASS[c.tone]}`}
      data-testid="energy-room-coverage"
      data-verdict={room.verdict}
    >
      {room.coverage === undefined || room.verdict === 'none'
        ? c.text
        : `${fmtInt(room.coverage * 100)}\u00A0%`}
    </td>
  );
}

/** Room-by-room design heat load (DIN EN 12831), grouped by storey. */
export function RoomLoadTable({ load }: { readonly load: HeatLoadResult }) {
  const { t } = useTranslation();
  const storeys = useProjectStore(selectProject).storeys;
  const heatedByNeighbours = load.rooms.some((r) => r.phi_HL_W < 0);
  return (
    <>
      <table className="mb-3 w-full text-xs tabular-nums" data-testid="energy-room-loads">
        <thead className="text-muted">
          <tr>
            <th className="text-left font-normal">{t('energy.rooms.room')}</th>
            <th className="text-right font-normal">θ [°C]</th>
            <th className="text-right font-normal">{t('energy.rooms.load')} [W]</th>
            <th className="text-right font-normal">[W/m²]</th>
            <th className="text-right font-normal">{t('energy.rooms.coverage')}</th>
          </tr>
        </thead>
        {storeys.map((storey) => {
          const rooms = load.rooms.filter((r) => r.storeyId === storey.id);
          if (rooms.length === 0) return null;
          return (
            <tbody key={storey.id}>
              {storeys.length > 1 && (
                <tr>
                  <td colSpan={5} className="pt-2 font-semibold text-slate-600">
                    {storey.name}
                  </td>
                </tr>
              )}
              {rooms.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td>{r.name ?? t(`roomUse.${r.use}`)}</td>
                  <td className="text-right">{fmtDec(r.theta_int_C, 0)}</td>
                  <td className="text-right">{fmtInt(r.phi_HL_W)}</td>
                  <td className="text-right">
                    {r.floorArea_m2 > 0 ? fmtInt(r.phi_HL_W / r.floorArea_m2) : '–'}
                  </td>
                  <CoverageCell room={r} />
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
      {heatedByNeighbours && (
        <p className="mb-3 text-xs text-muted">{t('energy.rooms.negative')}</p>
      )}
    </>
  );
}

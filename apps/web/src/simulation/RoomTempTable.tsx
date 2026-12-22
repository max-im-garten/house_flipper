import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import type { SimulationView } from './runScenario';

/** Room temperatures and heating power at the slider time; a row picks the chart's room. */
export function RoomTempTable(props: {
  readonly view: SimulationView;
  readonly hour: number;
  readonly roomId: string | undefined;
  readonly onRoom: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { view, hour } = props;
  return (
    <table className="mb-3 w-full text-xs tabular-nums" data-testid="sim-room-table">
      <thead className="text-muted">
        <tr>
          <th className="text-left font-normal">{t('sim.table.room')}</th>
          <th className="text-right font-normal">{t('sim.table.temp')}</th>
          <th className="text-right font-normal">{t('sim.table.set')}</th>
          <th className="text-right font-normal">{t('sim.table.heating')}</th>
        </tr>
      </thead>
      <tbody>
        {view.rooms.map((room, i) => {
          const theta = view.result.roomTemp_C[i]?.[hour] ?? 0;
          const cold = theta < room.setpoint_C - 1;
          return (
            <tr
              key={room.id}
              className={`border-t border-slate-100 ${room.id === props.roomId ? 'bg-sky-50' : ''}`}
              data-testid="sim-room-row"
            >
              <td>
                <button
                  type="button"
                  className="text-left hover:underline"
                  onClick={() => props.onRoom(room.id)}
                  aria-pressed={room.id === props.roomId}
                >
                  {room.name ?? t(`roomUse.${room.use}`)}
                </button>
                {room.ideal && <span className="block text-amber-800">{t('sim.ideal')}</span>}
              </td>
              <td
                className={`text-right ${cold ? 'font-semibold text-amber-800' : ''}`}
                data-testid="sim-room-temp"
              >
                {fmtDec(theta, 1)}
              </td>
              <td className="text-right text-muted">{fmtDec(room.setpoint_C, 0)}</td>
              <td className="text-right">{fmtInt(view.result.heating_W[i]?.[hour] ?? 0)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

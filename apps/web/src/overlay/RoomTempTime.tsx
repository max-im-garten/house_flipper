import { useTranslation } from 'react-i18next';
import { useSimulationStore } from '../simulation/simulationStore';
import { timeLabel } from '../simulation/timeLabel';
import { useProjectStore } from '../state/projectStore';

/** Legend part of the simulated room temperature: the time with a slider, or how to get one. */
export function RoomTempTime() {
  const { t } = useTranslation();
  const view = useSimulationStore((s) => s.view);
  const hour = useSimulationStore((s) => s.hour);
  const set = useSimulationStore((s) => s.set);
  const setPanelTab = useProjectStore((s) => s.setPanelTab);
  if (!view)
    return (
      <button
        type="button"
        className="mt-1 text-left text-primary-strong hover:underline"
        onClick={() => setPanelTab('simulation')}
        data-testid="overlay-roomtemp-run"
      >
        {t('overlay.roomTempRun')}
      </button>
    );
  return (
    <label className="mt-1 block">
      <span className="text-muted">{t('overlay.planOnlyTemp')} </span>
      <span className="tabular-nums" data-testid="overlay-roomtemp-time">
        {timeLabel(hour, view.spec.kind, t)}
      </span>
      <input
        type="range"
        className="w-full"
        min={0}
        max={view.result.hours - 1}
        value={hour}
        aria-label={t('sim.time')}
        onChange={(e) => set({ hour: Number(e.target.value) })}
      />
    </label>
  );
}

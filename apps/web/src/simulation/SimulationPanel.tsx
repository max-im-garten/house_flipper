import { useTranslation } from 'react-i18next';
import { OptionalNumberField, SelectField, CheckboxField } from '../energy/energyFields';
import { fmtDec, fmtInt } from '../energy/energyFormat';
import { useEnergySettings } from '../energy/useEnergySettings';
import { Section } from '../ui/Section';
import { RoomTempChart } from './RoomTempChart';
import { RoomTempTable } from './RoomTempTable';
import { ElementProfile } from './ElementProfile';
import { useSimulationStore } from './simulationStore';
import { timeLabel } from './timeLabel';

const KINDS = ['coldSnap', 'year'] as const;

function RunButton() {
  const { t } = useTranslation();
  const running = useSimulationStore((s) => s.running);
  const run = useSimulationStore((s) => s.run);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        className="rounded bg-primary px-3 py-1 text-white hover:bg-primary-strong disabled:opacity-60"
        disabled={running}
        onClick={run}
        data-testid="sim-run"
      >
        {t('sim.run')}
      </button>
      <span
        role="status"
        aria-live="polite"
        className="text-xs text-muted"
        data-testid="sim-status"
      >
        {running ? t('sim.running') : ''}
      </span>
    </div>
  );
}

function ScenarioForm() {
  const { t } = useTranslation();
  const s = useSimulationStore();
  const { heating } = useEnergySettings().energy;
  return (
    <Section title={t('sim.scenario')}>
      <SelectField
        label={t('sim.scenario')}
        value={s.kind}
        options={KINDS}
        optionLabel={(k) => t(`sim.kind.${k}`)}
        testId="sim-kind"
        onChange={(kind) => s.set({ kind })}
      />
      <CheckboxField
        label={t('sim.nightOff')}
        checked={s.nightOff}
        onChange={(nightOff) => s.set({ nightOff })}
      />
      <div className="grid grid-cols-2 gap-2">
        <OptionalNumberField
          label={t('sim.flowTemp')}
          unit="°C"
          value={s.flowTemp_C}
          placeholder={String(heating.flowTemp_C)}
          min={25}
          max={90}
          testId="sim-flow"
          onCommit={(flowTemp_C) => s.set({ flowTemp_C })}
        />
        <OptionalNumberField
          label={t('sim.returnTemp')}
          unit="°C"
          value={s.returnTemp_C}
          placeholder={String(heating.returnTemp_C)}
          min={20}
          max={80}
          testId="sim-return"
          onCommit={(returnTemp_C) => s.set({ returnTemp_C })}
        />
      </div>
      <p className="mb-2 text-xs text-muted">{t('sim.tempsHelp')}</p>
      <RunButton />
      {s.error && (
        <p className="mt-2 text-xs text-red-700">{t('sim.error', { message: s.error })}</p>
      )}
    </Section>
  );
}

function Results() {
  const { t } = useTranslation();
  const { view, hour, roomId, elementIndex, set } = useSimulationStore();
  if (!view)
    return (
      <p className="mt-3 text-xs text-muted" data-testid="sim-empty">
        {t('sim.empty')}
      </p>
    );
  const r = view.result;
  const ideal = view.rooms.filter((x) => x.ideal).length;
  const heat_kWh = r.energy.heating_J / 3.6e6;
  return (
    <Section title={t('sim.title')} testId="sim-results">
      <label className="mb-2 block">
        <span className="mb-1 flex justify-between text-xs text-muted">
          <span>{t('sim.time')}</span>
          <span className="tabular-nums text-slate-900" data-testid="sim-time">
            {timeLabel(hour, view.spec.kind, t)} · {t('sim.outdoor')}{' '}
            {fmtDec(r.outdoor_C[hour] ?? 0, 1)}
            {'\u00A0'}°C
          </span>
        </span>
        <input
          type="range"
          className="w-full"
          min={0}
          max={r.hours - 1}
          value={hour}
          onChange={(e) => set({ hour: Number(e.target.value) })}
          data-testid="sim-slider"
        />
      </label>
      <RoomTempChart view={view} roomId={roomId} hour={hour} onHour={(h) => set({ hour: h })} />
      <RoomTempTable view={view} hour={hour} roomId={roomId} onRoom={(id) => set({ roomId: id })} />
      <ElementProfile
        view={view}
        roomId={roomId}
        hour={hour}
        elementIndex={elementIndex}
        onElement={(i) => set({ elementIndex: i })}
      />
      <p className="mb-1 text-xs text-slate-800">
        {t('sim.summary', { kWh: `${fmtInt(heat_kWh)}\u00A0kWh` })}
      </p>
      {ideal > 0 && (
        <p className="mb-1 text-xs text-amber-800">{t('sim.idealNote', { count: ideal })}</p>
      )}
      {view.assumedMass.length > 0 && (
        <p className="text-xs text-muted">
          {t('sim.assumedMass', { list: view.assumedMass.join(', ') })}
        </p>
      )}
    </Section>
  );
}

/** "Simulation" tab: scenario, run in a Web Worker, results over time. */
export function SimulationPanel() {
  const { t } = useTranslation();
  return (
    <div data-testid="sim-panel">
      <p className="mb-2 text-xs text-muted">{t('sim.help')}</p>
      <ScenarioForm />
      <Results />
    </div>
  );
}

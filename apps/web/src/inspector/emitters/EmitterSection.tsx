import type { DetectedRoom } from '@hf/geometry';
import type { EmitterConditions } from '@hf/heating';
import type { NewRoomEmitter, RoomMeta, Storey } from '@hf/model';
import { DESIGN_INDOOR_TEMP_C } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { COVERAGE_TONE_CLASS, coverageText } from '../../energy/coverageText';
import { useEnergyAnalysis } from '../../energy/useEnergyAnalysis';
import { useEnergySettings } from '../../energy/useEnergySettings';
import { Section } from '../../ui/Section';
import { addEmitter, NEW_EMITTER } from './emitterCommands';
import { EmitterRow } from './EmitterRow';

const ADD_KINDS = [
  ['panelRadiator', 'emitter.addPanel'],
  ['underfloor', 'emitter.addUnderfloor'],
  ['other', 'emitter.addOther'],
] as const satisfies readonly (readonly [NewRoomEmitter['kind'], string])[];

/** The room's coverage of its design heat load, from the energy analysis. */
function CoverageLine({ storey, room }: { readonly storey: Storey; readonly room: DetectedRoom }) {
  const { t } = useTranslation();
  const load = useEnergyAnalysis().heatLoad;
  const r = load?.rooms.find((x) => x.storeyId === storey.id && x.roomKey === room.key);
  const c = r && coverageText(r, t);
  return (
    <p className="mb-2 text-xs" data-testid="emitter-coverage">
      <span className="text-muted">{t('emitter.coverage.label')}: </span>
      {c ? (
        <span className={`font-semibold ${COVERAGE_TONE_CLASS[c.tone]}`}>{c.text}</span>
      ) : (
        <span className="text-muted">{t('emitter.coverage.noLoad')}</span>
      )}
    </p>
  );
}

/** "Heizflächen": the room's emitters with their output at the current flow/return. */
export function EmitterSection(props: {
  readonly storey: Storey;
  readonly room: DetectedRoom;
  readonly meta: RoomMeta | undefined;
}) {
  const { t } = useTranslation();
  const { heating } = useEnergySettings().energy;
  const { meta, room } = props;
  const use = meta?.use ?? 'other';
  const conditions: EmitterConditions = {
    flow_C: heating.flowTemp_C,
    return_C: heating.returnTemp_C,
    room_C: meta?.targetTemp_C ?? DESIGN_INDOOR_TEMP_C[use],
    roomArea_m2: room.netArea_m2,
    bathroom: use === 'bathroom',
  };
  const emitters = meta?.emitters ?? [];
  return (
    <Section
      title={t('emitter.title')}
      help={t('emitter.help', { flow: heating.flowTemp_C, ret: heating.returnTemp_C })}
      testId="emitter-section"
    >
      <CoverageLine storey={props.storey} room={room} />
      {meta && emitters.length > 0 ? (
        <ul>
          {emitters.map((e) => (
            <EmitterRow key={e.id} meta={meta} emitter={e} conditions={conditions} />
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-xs text-muted">{t('emitter.none')}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {ADD_KINDS.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            className="rounded border border-border px-2 py-0.5 text-xs hover:bg-surface-muted"
            data-testid={`emitter-add-${kind}`}
            onClick={() => addEmitter(room, meta, NEW_EMITTER[kind])}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {emitters.some((e) => e.kind === 'panelRadiator') && (
        <p className="mt-2 text-xs text-muted">{t('emitter.unverified')}</p>
      )}
    </Section>
  );
}

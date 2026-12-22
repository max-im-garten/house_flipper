import { emitterOutput_W, type EmitterConditions } from '@hf/heating';
import type { RoomEmitter, RoomMeta } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { fmtInt } from '../../energy/energyFormat';
import { removeEmitter, replaceEmitter } from './emitterCommands';
import { OtherEmitterFields, PanelRadiatorFields, UnderfloorFields } from './EmitterFields';

/** One emitter: its kind, its output at the current settings, its fields and "Entfernen". */
export function EmitterRow(props: {
  readonly meta: RoomMeta;
  readonly emitter: RoomEmitter;
  readonly conditions: EmitterConditions;
}) {
  const { t } = useTranslation();
  const { meta, emitter: e } = props;
  const output = emitterOutput_W(e, props.conditions);
  const commit = (next: Parameters<typeof replaceEmitter>[2]) => replaceEmitter(meta, e.id, next);
  const title = e.kind === 'other' && e.label ? e.label : t(`emitter.kind.${e.kind}`);
  return (
    <li className="mb-2 rounded border border-border p-2" data-testid="emitter-row">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        <span className="text-xs tabular-nums text-muted" data-testid="emitter-output">
          {output === undefined
            ? t('emitter.unrated')
            : `${t('emitter.output')}: ${fmtInt(output)}\u00A0W`}
        </span>
        <button
          type="button"
          className="text-xs text-primary hover:underline"
          data-testid="emitter-remove"
          onClick={() => removeEmitter(meta, e.id)}
        >
          {t('emitter.remove')}
        </button>
      </div>
      {e.kind === 'panelRadiator' && <PanelRadiatorFields e={e} commit={commit} />}
      {e.kind === 'underfloor' && (
        <UnderfloorFields e={e} roomArea_m2={props.conditions.roomArea_m2} commit={commit} />
      )}
      {e.kind === 'other' && <OtherEmitterFields e={e} commit={commit} />}
    </li>
  );
}

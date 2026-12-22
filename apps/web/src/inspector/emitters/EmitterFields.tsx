import {
  PANEL_RADIATOR_TYPES,
  type NewRoomEmitter,
  type OtherEmitter,
  type PanelRadiator,
  type Underfloor,
} from '@hf/model';
import { PANEL_RADIATOR_HEIGHTS_M } from '@hf/heating';
import { useTranslation } from 'react-i18next';
import { OptionalNumberField, SelectField } from '../../energy/energyFields';
import { formatNumber } from '../../format/numbers';
import { CmField, CommitInput, Field } from '../fields';

type Commit = (next: NewRoomEmitter) => void;

/** A required number: clearing the field keeps the old value. */
function NumberField(props: {
  readonly label: string;
  readonly unit: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly testId?: string;
  readonly onCommit: (v: number) => void;
}) {
  const { onCommit, ...rest } = props;
  return (
    <OptionalNumberField
      {...rest}
      onCommit={(v) => {
        if (v !== undefined) onCommit(v);
      }}
    />
  );
}

const heightKey = (m: number) => String(Math.round(m * 1000));

export function PanelRadiatorFields({
  e,
  commit,
}: {
  readonly e: PanelRadiator;
  readonly commit: Commit;
}) {
  const { t } = useTranslation();
  const { id: _id, ...data } = e;
  const heights = [...new Set([...PANEL_RADIATOR_HEIGHTS_M.map(heightKey), heightKey(e.height_m)])];
  return (
    <div className="grid grid-cols-3 gap-x-2">
      <SelectField
        label={t('emitter.panelType')}
        value={e.panelType}
        options={PANEL_RADIATOR_TYPES}
        optionLabel={(type) => t('emitter.panelTypeOption', { type })}
        testId="emitter-panel-type"
        onChange={(panelType) => commit({ ...data, panelType })}
      />
      <SelectField
        label={t('emitter.height')}
        value={heightKey(e.height_m)}
        options={heights}
        optionLabel={(mm) => t('emitter.heightOption', { mm })}
        testId="emitter-height"
        onChange={(mm) => commit({ ...data, height_m: Number(mm) / 1000 })}
      />
      <CmField
        label={`${t('emitter.length')} [cm]`}
        value_m={e.length_m}
        testId="emitter-length"
        onCommit={(length_m) => commit({ ...data, length_m })}
      />
    </div>
  );
}

export function UnderfloorFields(props: {
  readonly e: Underfloor;
  readonly roomArea_m2: number;
  readonly commit: Commit;
}) {
  const { t } = useTranslation();
  const { id: _id, ...data } = props.e;
  const { area_m2: _area, ...withoutArea } = data;
  return (
    <div className="grid grid-cols-2 gap-x-2">
      <OptionalNumberField
        label={t('emitter.area')}
        unit="m²"
        value={data.area_m2}
        placeholder={formatNumber(props.roomArea_m2, 1, 1, false)}
        min={0.1}
        max={1000}
        onCommit={(v) => props.commit(v === undefined ? withoutArea : { ...data, area_m2: v })}
      />
      <NumberField
        label={t('emitter.specificOutput')}
        unit="W/m²"
        value={data.specificOutput_W_m2}
        min={1}
        max={300}
        onCommit={(v) => props.commit({ ...data, specificOutput_W_m2: v })}
      />
      <NumberField
        label={t('emitter.ratedFlow')}
        unit="°C"
        value={data.ratedFlow_C}
        min={20}
        max={70}
        onCommit={(v) => props.commit({ ...data, ratedFlow_C: v })}
      />
      <NumberField
        label={t('emitter.ratedReturn')}
        unit="°C"
        value={data.ratedReturn_C}
        min={15}
        max={70}
        onCommit={(v) => props.commit({ ...data, ratedReturn_C: v })}
      />
    </div>
  );
}

export function OtherEmitterFields({
  e,
  commit,
}: {
  readonly e: OtherEmitter;
  readonly commit: Commit;
}) {
  const { t } = useTranslation();
  const { id: _id, ...data } = e;
  const { label: _label, ...withoutLabel } = data;
  return (
    <>
      <Field label={t('emitter.label')}>
        <CommitInput
          key={data.label ?? ''}
          value={data.label ?? ''}
          onCommit={(text) =>
            commit(text.trim() === '' ? withoutLabel : { ...data, label: text.trim() })
          }
        />
      </Field>
      <div className="grid grid-cols-2 gap-x-2">
        <NumberField
          label={t('emitter.phiN')}
          unit="W"
          value={data.Phi_n_W}
          min={1}
          max={50000}
          testId="emitter-phi-n"
          onCommit={(v) => commit({ ...data, Phi_n_W: v })}
        />
        <NumberField
          label={t('emitter.exponent')}
          unit="–"
          value={data.exponent_n}
          min={0.8}
          max={2}
          onCommit={(v) => commit({ ...data, exponent_n: v })}
        />
      </div>
    </>
  );
}

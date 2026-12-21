import { defaultN50_per_h } from '@hf/energy';
import {
  updateEnergySettings,
  updateVentilation,
  type ThermalBridgeOption,
  type VentilationKind,
} from '@hf/model';
import { THERMAL_BRIDGE_SURCHARGE_W_M2K } from '@hf/physics';
import { useTranslation } from 'react-i18next';
import { fmt } from '../constructions/format';
import { OptionalNumberField, SelectField } from './energyFields';
import { Section } from '../ui/Section';
import { toInput } from './parseNumber';
import { useEnergySettings } from './useEnergySettings';

const VENTILATION: readonly VentilationKind[] = ['window', 'exhaustAir', 'balanced'];
const BRIDGES: readonly ThermalBridgeOption[] = [
  'default',
  'beiblatt2CategoryA',
  'beiblatt2CategoryB',
  'internalInsulation',
  'none',
];

/** Ventilation, airtightness and the flat-rate thermal bridge surcharge. */
export function EnvelopeSettings() {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const vent = energy.ventilation;
  const recovery = vent.heatRecovery;
  return (
    <Section
      title={t('energy.envelope.title')}
      collapsible
      defaultOpen={false}
      id="energy-envelope"
    >
      <SelectField
        label={t('energy.envelope.ventilation')}
        value={vent.kind}
        options={VENTILATION}
        optionLabel={(k) => t(`energy.ventilationKind.${k}`)}
        onChange={(kind) => apply((p) => updateVentilation(p, { kind }))}
      />
      {vent.kind === 'balanced' && (
        <OptionalNumberField
          label={t('energy.envelope.heatRecovery')}
          unit="%"
          value={recovery === undefined ? undefined : recovery * 100}
          placeholder="0"
          min={0}
          max={95}
          onCommit={(v) =>
            apply((p) => updateVentilation(p, { heatRecovery: v === undefined ? v : v / 100 }))
          }
        />
      )}
      <OptionalNumberField
        label={t('energy.envelope.n50')}
        unit="1/h"
        value={vent.n50_per_h}
        placeholder={t('energy.envelope.n50Default', {
          value: toInput(defaultN50_per_h(energy.constructionYear)),
        })}
        min={0.2}
        max={20}
        onCommit={(v) => apply((p) => updateVentilation(p, { n50_per_h: v }))}
      />
      <SelectField
        label={t('energy.envelope.thermalBridge')}
        value={energy.thermalBridge}
        options={BRIDGES}
        optionLabel={(k) =>
          `${t(`energy.thermalBridge.${k}`)} (ΔU = ${fmt(THERMAL_BRIDGE_SURCHARGE_W_M2K[k])})`
        }
        onChange={(thermalBridge) => apply((p) => updateEnergySettings(p, { thermalBridge }))}
      />
    </Section>
  );
}

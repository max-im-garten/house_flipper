import {
  updateHeatGenerator,
  updateHeatingSystem,
  type EmitterKind,
  type GeneratorKind,
  type HotWaterKind,
} from '@hf/model';
import { useTranslation } from 'react-i18next';
import { CheckboxField, OptionalNumberField, SelectField } from './energyFields';
import { Section } from '../ui/Section';
import { useEnergySettings } from './useEnergySettings';

const GENERATORS: readonly GeneratorKind[] = [
  'gasCondensing',
  'gasLowTemperature',
  'oilCondensing',
  'oilLowTemperature',
  'heatPumpAir',
  'heatPumpBrine',
  'heatPumpWater',
  'pelletBoiler',
  'logWoodBoiler',
  'districtHeating',
  'electricDirect',
];
const EMITTERS: readonly EmitterKind[] = ['radiators', 'underfloor', 'mixed'];
const HOT_WATER: readonly HotWaterKind[] = ['central', 'electricInstantaneous'];

/** Emitters, flow/return temperatures and distribution. */
function CircuitFields() {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const h = energy.heating;
  return (
    <>
      <SelectField
        label={t('energy.heating.emitters')}
        value={h.emitters}
        options={EMITTERS}
        optionLabel={(k) => t(`energy.emitter.${k}`)}
        onChange={(emitters) => apply((p) => updateHeatingSystem(p, { emitters }))}
      />
      <div className="grid grid-cols-2 gap-2">
        <OptionalNumberField
          label={t('energy.heating.flowTemp')}
          unit="°C"
          value={h.flowTemp_C}
          min={25}
          max={90}
          testId="energy-flow-temp"
          onCommit={(v) =>
            v !== undefined && apply((p) => updateHeatingSystem(p, { flowTemp_C: v }))
          }
        />
        <OptionalNumberField
          label={t('energy.heating.returnTemp')}
          unit="°C"
          value={h.returnTemp_C}
          min={20}
          max={80}
          testId="energy-return-temp"
          onCommit={(v) =>
            v !== undefined && apply((p) => updateHeatingSystem(p, { returnTemp_C: v }))
          }
        />
      </div>
      <CheckboxField
        label={t('energy.heating.insideEnvelope')}
        checked={h.distributionInsideEnvelope}
        onChange={(c) => apply((p) => updateHeatingSystem(p, { distributionInsideEnvelope: c }))}
      />
      <CheckboxField
        label={t('energy.heating.balanced')}
        checked={h.hydraulicallyBalanced}
        onChange={(c) => apply((p) => updateHeatingSystem(p, { hydraulicallyBalanced: c }))}
      />
    </>
  );
}

function HotWaterFields() {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const h = energy.heating;
  return (
    <>
      <SelectField
        label={t('energy.heating.hotWater')}
        value={h.hotWater.kind}
        options={HOT_WATER}
        optionLabel={(k) => t(`energy.hotWater.${k}`)}
        onChange={(kind) =>
          apply((p) => updateHeatingSystem(p, { hotWater: { ...h.hotWater, kind } }))
        }
      />
      {h.hotWater.kind === 'central' && (
        <CheckboxField
          label={t('energy.heating.circulation')}
          checked={h.hotWater.circulation}
          onChange={(circulation) =>
            apply((p) => updateHeatingSystem(p, { hotWater: { ...h.hotWater, circulation } }))
          }
        />
      )}
      <CheckboxField
        label={t('energy.heating.solarThermal')}
        checked={h.solarThermal}
        onChange={(solarThermal) => apply((p) => updateHeatingSystem(p, { solarThermal }))}
      />
    </>
  );
}

/** Generator, heating circuit and hot water. */
export function HeatingSettings() {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const h = energy.heating;
  return (
    <Section title={t('energy.heating.title')} collapsible defaultOpen={false} id="energy-heating">
      <SelectField
        label={t('energy.heating.generator')}
        value={h.generator.kind}
        options={GENERATORS}
        optionLabel={(k) => t(`energy.generator.${k}`)}
        testId="energy-generator"
        onChange={(kind) => apply((p) => updateHeatGenerator(p, { kind }))}
      />
      <OptionalNumberField
        label={t('energy.heating.installYear')}
        value={h.generator.installYear}
        min={1950}
        max={2100}
        onCommit={(installYear) => apply((p) => updateHeatGenerator(p, { installYear }))}
      />
      <CircuitFields />
      <HotWaterFields />
    </Section>
  );
}

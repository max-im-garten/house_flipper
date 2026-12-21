import { DEFAULT_PRICES_EUR_KWH, GENERATOR_CARRIER } from '@hf/heating';
import { setEnergyPrice, type EnergyCarrier } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { OptionalNumberField } from './energyFields';
import { Section } from '../ui/Section';
import { toInput } from './parseNumber';
import { useEnergySettings } from './useEnergySettings';

/** Energy prices in ct/kWh for the carriers the heating system uses (always electricity). */
export function PriceSettings() {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const carriers: readonly EnergyCarrier[] = [
    ...new Set<EnergyCarrier>([GENERATOR_CARRIER[energy.heating.generator.kind], 'electricity']),
  ];
  return (
    <Section title={t('energy.prices.title')} collapsible defaultOpen={false} id="energy-prices">
      {carriers.map((c) => {
        const price = energy.prices[c];
        return (
          <OptionalNumberField
            key={c}
            label={t(`energy.carrier.${c}`)}
            unit="ct/kWh"
            value={price === undefined ? undefined : price * 100}
            placeholder={toInput(DEFAULT_PRICES_EUR_KWH[c] * 100, 1)}
            min={0}
            max={200}
            onCommit={(v) => apply((p) => setEnergyPrice(p, c, v === undefined ? v : v / 100))}
          />
        );
      })}
      <p className="text-xs text-muted">{t('energy.prices.help')}</p>
    </Section>
  );
}

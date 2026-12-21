import type { SiteClimate } from '@hf/climate';
import { updateEnergySettings } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { CommitInput, Field } from '../inspector/fields';
import { OptionalNumberField } from './energyFields';
import { Section } from '../ui/Section';
import { toInput } from './parseNumber';
import { useEnergySettings } from './useEnergySettings';

/** Location (climate and design temperature) and the year of construction. */
export function SiteSettings({ site }: { readonly site: SiteClimate }) {
  const { t } = useTranslation();
  const { energy, apply } = useEnergySettings();
  const lookedUp = site.designOutdoorTemp_C;
  return (
    <Section title={t('energy.site.title')} collapsible defaultOpen={true} id="energy-site">
      <Field label={t('energy.site.postcode')}>
        <CommitInput
          key={energy.postcode}
          value={energy.postcode}
          testId="energy-postcode"
          onCommit={(text) => apply((p) => updateEnergySettings(p, { postcode: text.trim() }))}
        />
      </Field>
      <p className="-mt-2 mb-3 text-xs text-muted" data-testid="energy-climate">
        {site.matchedBy === 'postcode'
          ? t('energy.site.matched', { location: site.location, region: site.region.name })
          : t('energy.site.fallback', { region: site.region.name })}
      </p>
      <OptionalNumberField
        label={t('energy.site.designTemp')}
        unit="°C"
        value={energy.designOutdoorTemp_C}
        placeholder={lookedUp === undefined ? t('energy.site.noDesignTemp') : toInput(lookedUp, 1)}
        min={-30}
        max={10}
        onCommit={(v) => apply((p) => updateEnergySettings(p, { designOutdoorTemp_C: v }))}
      />
      <OptionalNumberField
        label={t('energy.site.constructionYear')}
        value={energy.constructionYear}
        min={1800}
        max={2100}
        onCommit={(v) => apply((p) => updateEnergySettings(p, { constructionYear: v }))}
      />
    </Section>
  );
}

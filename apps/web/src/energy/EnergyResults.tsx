import type { EnergyAnalysis } from '@hf/energy';
import { useTranslation } from 'react-i18next';
import { ReadOnly } from '../inspector/fields';
import { fmtDec, fmtInt } from './energyFormat';
import { RoomLoadTable } from './RoomLoadTable';
import { EnergyHeadline } from './EnergyHeadline';
import { Section } from '../ui/Section';

/** A label followed by its formula symbol, e.g. "Nutzfläche A_N". */
function Quantity(props: { readonly text: string; readonly main: string; readonly sub?: string }) {
  return (
    <>
      {props.text}{' '}
      <span className="italic">
        {props.main}
        {props.sub && <sub>{props.sub}</sub>}
      </span>
    </>
  );
}

const kWh = (n: number) => `${fmtInt(n)}\u00A0kWh/a`;

/** Annual figures with the local climate: what the bills should roughly show. */
function AnnualFigures({ a }: { readonly a: EnergyAnalysis }) {
  const { t } = useTranslation();
  const { heat, hotWater_kWh, system } = a.local;
  const perM2 = (n: number) => fmtInt(n / a.netFloorArea_m2);
  return (
    <>
      <ReadOnly
        label={t('energy.result.heatingDemand')}
        value={`${kWh(heat.Q_h_kWh_a)} · ${perM2(heat.Q_h_kWh_a)}\u00A0kWh/m²`}
        testId="energy-qh"
      />
      <ReadOnly label={t('energy.result.hotWater')} value={kWh(hotWater_kWh)} />
      {system.finalEnergy.map((c) => (
        <ReadOnly
          key={c.carrier}
          label={`${t('energy.result.finalEnergy')} ${t(`energy.carrier.${c.carrier}`)}`}
          value={kWh(c.kWh)}
          testId={`energy-final-${c.carrier}`}
        />
      ))}
      {system.seasonalPerformanceFactor !== undefined && (
        <ReadOnly
          label={t('energy.result.spf')}
          value={fmtDec(system.seasonalPerformanceFactor, 1)}
        />
      )}
      <ReadOnly label={t('energy.result.primaryEnergy')} value={kWh(system.primaryEnergy_kWh)} />
      <ReadOnly label={t('energy.result.co2')} value={`${fmtInt(system.co2_kg)}\u00A0kg/a`} />
      <ReadOnly
        label={t('energy.result.costs')}
        value={`${fmtInt(system.costs_EUR)}\u00A0€/a`}
        testId="energy-costs"
      />
    </>
  );
}

function BuildingFigures({ a }: { readonly a: EnergyAnalysis }) {
  const { t } = useTranslation();
  const heat = a.reference.heat;
  return (
    <>
      <ReadOnly
        label={<Quantity text={t('energy.result.volume')} main="V" sub="e" />}
        value={`${fmtInt(a.heatedVolume_m3)}\u00A0m³`}
      />
      <ReadOnly
        label={<Quantity text={t('energy.result.floorArea')} main="A" sub="N" />}
        value={`${fmtInt(a.netFloorArea_m2)}\u00A0m²`}
      />
      <ReadOnly
        label={<Quantity text={t('energy.result.envelope')} main="A" />}
        value={`${fmtInt(heat.envelopeArea_m2)}\u00A0m²`}
      />
      <ReadOnly
        label={<Quantity text={t('energy.result.compactness')} main="A/V" sub="e" />}
        value={`${fmtDec(heat.A_V_ratio_1_m, 2)}\u00A01/m`}
      />
      <ReadOnly
        label={<Quantity text={t('energy.result.transmission')} main="H′" sub="T" />}
        value={`${fmtDec(heat.H_T_prime_W_m2K, 2)}\u00A0W/(m²K)`}
        testId="energy-ht"
      />
      <ReadOnly
        label={<Quantity text={t('energy.result.ventilationLoss')} main="H" sub="V" />}
        value={`${fmtInt(heat.H_V_W_K)}\u00A0W/K`}
      />
    </>
  );
}

function RoomLoads({ a }: { readonly a: EnergyAnalysis }) {
  const { t } = useTranslation();
  if (!a.heatLoad)
    return <p className="mb-2 text-xs text-muted">{t('energy.rooms.needsPostcode')}</p>;
  return (
    <>
      <ReadOnly
        label={t('energy.rooms.total')}
        value={`${fmtDec(a.heatLoad.total_W / 1000, 1)}\u00A0kW`}
        testId="energy-heat-load"
      />
      <p className="mb-2 text-xs text-muted">
        {t('energy.rooms.basis', {
          theta: fmtDec(a.heatLoad.designOutdoorTemp_C, 1),
          n50: fmtDec(a.heatLoad.n50_per_h, 1),
        })}
      </p>
      <RoomLoadTable load={a.heatLoad} />
    </>
  );
}

/** The results of the energy tab: headline card, then details in collapsible sections. */
export function EnergyResults(props: {
  readonly analysis: EnergyAnalysis;
  /** Analysis after the enabled measures, if any. */
  readonly after?: EnergyAnalysis | undefined;
}) {
  const a = props.analysis;
  const { t } = useTranslation();
  return (
    <div data-testid="energy-results">
      <EnergyHeadline analysis={a} after={props.after} />
      <Section
        title={t('energy.result.annual')}
        collapsible
        defaultOpen={false}
        testId="energy-annual"
      >
        <AnnualFigures a={a} />
      </Section>
      <Section title={t('energy.result.buildingFigures')} collapsible defaultOpen={false}>
        <BuildingFigures a={a} />
      </Section>
      <Section
        title={t('energy.rooms.title')}
        collapsible
        defaultOpen={false}
        testId="energy-rooms"
        id="energy-room-loads-section"
      >
        <RoomLoads a={a} />
      </Section>
    </div>
  );
}

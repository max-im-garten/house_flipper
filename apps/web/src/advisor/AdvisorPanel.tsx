import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEnergyAnalysis } from '../energy/useEnergyAnalysis';
import { RecommendationCard } from './RecommendationCard';
import { RoadmapSection } from './RoadmapSection';
import { useRecommendations } from './useRecommendations';

/** The "Beratung" tab: renovation recommendations with conventional and ecological variants. */
export function AdvisorPanel() {
  const { t } = useTranslation();
  const [ecoFirst, setEcoFirst] = useState(false);
  const baseline = useEnergyAnalysis();
  const recs = useRecommendations();
  return (
    <div data-testid="advisor-panel">
      <h2 className="mb-1 font-semibold">{t('advisor.title')}</h2>
      <p className="mb-2 text-xs text-muted">{t('advisor.intro')}</p>
      <RoadmapSection />
      <label className="mb-3 flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          checked={ecoFirst}
          onChange={(e) => setEcoFirst(e.target.checked)}
          data-testid="advisor-eco-first"
        />
        {t('advisor.ecoFirst')}
      </label>
      {baseline.heatedVolume_m3 <= 0 ? (
        <p className="text-sm text-muted">{t('advisor.empty')}</p>
      ) : recs.length === 0 ? (
        <p className="text-sm text-muted">{t('advisor.none')}</p>
      ) : (
        recs.map((r) => <RecommendationCard key={r.id} rec={r} ecoFirst={ecoFirst} />)
      )}
      <p className="mt-3 text-xs text-muted">{t('advisor.disclaimer')}</p>
    </div>
  );
}

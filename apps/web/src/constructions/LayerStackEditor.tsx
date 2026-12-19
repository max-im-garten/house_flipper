import type { Material } from '@hf/materials-db';
import { insertLayer, moveLayer, removeLayer, replaceLayer, type Layer } from '@hf/model';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayerRow } from './LayerRow';
import { MaterialPicker } from './MaterialPicker';

/** Default thickness of a newly added layer, overwritten by the first offered product thickness. */
const NEW_LAYER_THICKNESS_M = 0.1;

/** Ordered layer list (inside → outside) with add, remove, reorder and edit. */
export function LayerStackEditor(props: {
  readonly layers: readonly Layer[];
  readonly onChange: (layers: Layer[]) => void;
}) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const { layers, onChange } = props;
  const add = (m: Material) => {
    const thickness_m =
      m.thicknesses_m?.[0] ?? (m.sd_m !== undefined ? 0.0002 : NEW_LAYER_THICKNESS_M);
    onChange(insertLayer(layers, layers.length, { materialId: m.id, thickness_m }));
    setAdding(false);
  };
  return (
    <div data-testid="layer-stack">
      <p className="mb-1 flex justify-between text-xs text-slate-500">
        <span>{t('construction.order')}</span>
        <span>↑ {t('construction.inside')}</span>
      </p>
      {layers.length === 0 && (
        <p className="mb-2 text-xs text-slate-500">{t('construction.empty')}</p>
      )}
      <ol>
        {layers.map((layer, i) => (
          <LayerRow
            key={`${i}-${layer.materialId}`}
            layer={layer}
            index={i}
            count={layers.length}
            onChange={(l) => onChange(replaceLayer(layers, i, l))}
            onMove={(to) => onChange(moveLayer(layers, i, to))}
            onRemove={() => onChange(removeLayer(layers, i))}
          />
        ))}
      </ol>
      <p className="mb-2 text-right text-xs text-slate-500">↓ {t('construction.outside')}</p>
      {adding ? (
        <MaterialPicker onPick={add} onClose={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          className="rounded border border-sky-400 px-3 py-1 text-sky-700 hover:bg-sky-50"
          data-testid="add-layer"
          onClick={() => setAdding(true)}
        >
          {t('construction.addLayer')}
        </button>
      )}
    </div>
  );
}

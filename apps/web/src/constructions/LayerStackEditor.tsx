import type { Material } from '@hf/materials-db';
import {
  moveReference,
  replaceLayer,
  stackInsert,
  stackMove,
  stackRemove,
  type LayerStack,
} from '@hf/model';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCatalogueStore } from './catalogueStore';
import { LayerRow } from './LayerRow';
import { MaterialPicker } from './MaterialPicker';
import { ReferenceRow } from './ReferenceRow';

/** Default thickness of a newly added layer, overwritten by the first offered product thickness. */
const NEW_LAYER_THICKNESS_M = 0.1;

/**
 * Ordered layer list (side A / inside → side B / outside) with add, remove, reorder and edit.
 * For walls, the drawn line is a movable row: layers above it grow the wall towards side A,
 * layers below it towards side B.
 */
export function LayerStackEditor(props: {
  readonly stack: LayerStack;
  readonly withReference: boolean;
  readonly sideLabels: { readonly a: string; readonly b: string };
  readonly onChange: (stack: LayerStack) => void;
}) {
  const { t } = useTranslation();
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const { stack, onChange, withReference } = props;
  const { layers, referenceIndex: r } = stack;
  const n = layers.length;
  const reference = (at: number, inLayer?: string) =>
    withReference && r === at ? (
      <ReferenceRow
        inLayer={inLayer}
        canMoveUp={r > 0}
        canMoveDown={r < n}
        onMove={(delta) => onChange(moveReference(stack, delta))}
      />
    ) : null;
  return (
    <div data-testid="layer-stack">
      <p className="mb-1 flex justify-between text-xs text-slate-500">
        <span>{t('construction.order', props.sideLabels)}</span>
        <span>↑ {props.sideLabels.a}</span>
      </p>
      {n === 0 && <p className="mb-2 text-xs text-slate-500">{t('construction.empty')}</p>}
      <ol>
        {layers.map((layer, i) => (
          <Fragment key={`${i}-${layer.materialId}`}>
            {reference(i)}
            <LayerRow
              layer={layer}
              index={i}
              canMoveUp={i > 0 || (withReference && r === 0)}
              canMoveDown={i < n - 1 || (withReference && r === n)}
              onChange={(l) => onChange({ ...stack, layers: replaceLayer(layers, i, l) })}
              onMove={(to) => onChange(stackMove(stack, i, to))}
              onRemove={() => onChange(stackRemove(stack, i))}
            />
            {reference(i + 0.5, catalogue.material(layer.materialId)?.name_de ?? layer.materialId)}
          </Fragment>
        ))}
        {n > 0 && reference(n)}
      </ol>
      <p className="mb-2 text-right text-xs text-slate-500">↓ {props.sideLabels.b}</p>
      <AddLayer
        onAdd={(m) => {
          const thickness_m =
            m.thicknesses_m?.[0] ?? (m.sd_m !== undefined ? 0.0002 : NEW_LAYER_THICKNESS_M);
          onChange(stackInsert(stack, n, { materialId: m.id, thickness_m }));
        }}
      />
    </div>
  );
}

/** "+ Schicht": opens the material picker; the new layer goes to the outside end. */
function AddLayer({ onAdd }: { readonly onAdd: (m: Material) => void }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  return adding ? (
    <MaterialPicker
      onPick={(m) => {
        onAdd(m);
        setAdding(false);
      }}
      onClose={() => setAdding(false)}
    />
  ) : (
    <button
      type="button"
      className="rounded border border-sky-400 px-3 py-1 text-sky-700 hover:bg-sky-50"
      data-testid="add-layer"
      onClick={() => setAdding(true)}
    >
      {t('construction.addLayer')}
    </button>
  );
}

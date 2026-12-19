import type { Material } from '@hf/materials-db';
import type { Layer } from '@hf/model';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CmField } from '../inspector/fields';
import { useCatalogueStore } from './catalogueStore';
import { InhomogeneousFields, VentilationSelect } from './LayerOptions';
import { MaterialPicker } from './MaterialPicker';

type PickerTarget = 'main' | 'part' | null;

interface LayerRowProps {
  readonly layer: Layer;
  readonly index: number;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly onChange: (layer: Layer) => void;
  readonly onMove: (to: number) => void;
  readonly onRemove: () => void;
}

/** One layer: material, thickness, optional inhomogeneous part / air-layer ventilation. */
export function LayerRow(props: LayerRowProps) {
  const { t } = useTranslation();
  const { layer, onChange } = props;
  const catalogue = useCatalogueStore((s) => s.catalogue);
  const material = catalogue.material(layer.materialId);
  const [picker, setPicker] = useState<PickerTarget>(null);
  const onPick = (m: Material) => {
    const part = layer.inhomogeneous;
    if (picker === 'part' && part)
      onChange({ ...layer, inhomogeneous: { ...part, materialId: m.id } });
    else onChange({ ...layer, materialId: m.id });
    setPicker(null);
  };
  return (
    <li className="mb-2 rounded border border-slate-200 p-2" data-testid="layer-row">
      <LayerHeader
        {...props}
        name={material?.name_de ?? layer.materialId}
        onPick={() => setPicker('main')}
      />
      {picker && <MaterialPicker onPick={onPick} onClose={() => setPicker(null)} />}
      <CmField
        label={t('construction.thickness')}
        value_m={layer.thickness_m}
        testId="layer-thickness"
        onCommit={(m) => onChange({ ...layer, thickness_m: m })}
      />
      {material?.category === 'air-layer' ? (
        <VentilationSelect layer={layer} onChange={onChange} />
      ) : (
        <InhomogeneousFields
          layer={layer}
          catalogue={catalogue}
          onChange={onChange}
          onPickPart={() => setPicker('part')}
        />
      )}
    </li>
  );
}

function LayerHeader(
  props: LayerRowProps & { readonly name: string; readonly onPick: () => void },
) {
  const { t } = useTranslation();
  const { index } = props;
  return (
    <div className="mb-2 flex items-start gap-1">
      <span className="mt-0.5 text-xs text-slate-400">{index + 1}</span>
      <button
        type="button"
        className="flex-1 text-left font-medium hover:text-sky-700"
        title={t('construction.chooseMaterial')}
        data-testid="layer-material"
        onClick={props.onPick}
      >
        {props.name}
      </button>
      <IconButton
        label={t('construction.moveIn')}
        text="↑"
        disabled={!props.canMoveUp}
        onClick={() => props.onMove(index - 1)}
      />
      <IconButton
        label={t('construction.moveOut')}
        text="↓"
        disabled={!props.canMoveDown}
        onClick={() => props.onMove(index + 1)}
      />
      <IconButton label={t('construction.remove')} text="✕" onClick={props.onRemove} />
    </div>
  );
}

export function IconButton(props: {
  readonly label: string;
  readonly text: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="rounded px-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled ?? false}
      onClick={props.onClick}
    >
      {props.text}
    </button>
  );
}

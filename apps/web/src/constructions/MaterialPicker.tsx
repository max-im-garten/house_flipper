import type { Material, MaterialCategory, MaterialKind } from '@hf/materials-db';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { inputClass } from '../inspector/fields';
import { useCatalogueStore } from './catalogueStore';
import { CategorySelect } from './CategorySelect';
import { MaterialHits } from './MaterialHits';
import { UserMaterialForm } from './UserMaterialForm';

const KINDS: readonly MaterialKind[] = ['generic', 'product', 'user'];

interface Filters {
  readonly text: string;
  readonly category: MaterialCategory | '';
  readonly kind: MaterialKind | '';
  readonly maxLambda: string;
  readonly bioBased: boolean;
}

function useHits(f: Filters): Material[] {
  const catalogue = useCatalogueStore((s) => s.catalogue);
  return useMemo(() => {
    const lambda = Number(f.maxLambda.replace(',', '.'));
    return catalogue.searchMaterials({
      text: f.text,
      ...(f.category ? { category: f.category } : {}),
      ...(f.kind ? { kind: f.kind } : {}),
      ...(f.maxLambda && Number.isFinite(lambda) ? { maxLambda_W_mK: lambda } : {}),
      ...(f.bioBased ? { bioBased: true } : {}),
    });
  }, [catalogue, f]);
}

/** Searchable material list with category, origin and λ filters. */
export function MaterialPicker(props: {
  readonly onPick: (m: Material) => void;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const [f, setF] = useState<Filters>({
    text: '',
    category: '',
    kind: '',
    maxLambda: '',
    bioBased: false,
  });
  const [adding, setAdding] = useState(false);
  const hits = useHits(f);
  if (adding) {
    const initialCategory = f.category || 'insulation';
    return (
      <UserMaterialForm
        initialCategory={initialCategory}
        onDone={(m) => (m ? props.onPick(m) : setAdding(false))}
      />
    );
  }
  return (
    <div className="mb-3 rounded border border-sky-300 bg-sky-50 p-2" data-testid="material-picker">
      <input
        className={inputClass}
        placeholder={t('picker.search')}
        value={f.text}
        autoFocus
        data-testid="material-search"
        onChange={(e) => setF({ ...f, text: e.target.value })}
      />
      <FilterRow f={f} setF={setF} />
      <label className="mt-1 flex items-center gap-1.5 text-xs">
        <input
          type="checkbox"
          checked={f.bioBased}
          data-testid="material-bio-based"
          onChange={(e) => setF({ ...f, bioBased: e.target.checked })}
        />
        {t('picker.bioBased')}
      </label>
      <MaterialHits hits={hits} onPick={props.onPick} />
      <div className="mt-2 flex justify-between">
        <button
          type="button"
          className="text-sky-700 hover:underline"
          onClick={() => setAdding(true)}
        >
          {t('userMaterial.add')}
        </button>
        <button type="button" className="text-slate-600 hover:underline" onClick={props.onClose}>
          {t('picker.close')}
        </button>
      </div>
    </div>
  );
}

function FilterRow({ f, setF }: { readonly f: Filters; readonly setF: (f: Filters) => void }) {
  const { t } = useTranslation();
  return (
    <div className="mt-2 grid grid-cols-3 gap-1">
      <CategorySelect
        allowAll
        value={f.category}
        onChange={(category) => setF({ ...f, category })}
      />
      <select
        className={inputClass}
        aria-label={t('picker.kind')}
        value={f.kind}
        onChange={(e) => setF({ ...f, kind: e.target.value as MaterialKind | '' })}
      >
        <option value="">{t('picker.all')}</option>
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {t(`materialKind.${k}`)}
          </option>
        ))}
      </select>
      <input
        className={inputClass}
        placeholder={t('picker.maxLambda')}
        title={t('picker.maxLambda')}
        inputMode="decimal"
        data-testid="material-max-lambda"
        value={f.maxLambda}
        onChange={(e) => setF({ ...f, maxLambda: e.target.value })}
      />
    </div>
  );
}

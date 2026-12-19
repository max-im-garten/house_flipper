import type { Material, MaterialCategory } from '@hf/materials-db';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, inputClass } from '../inspector/fields';
import { useCatalogueStore } from './catalogueStore';
import { CategorySelect } from './CategorySelect';
import { FORM_KEYS, userMaterialFromForm, type FormKey } from './userMaterialInput';

/** Form for a user-defined product. Calls onDone with the new material, or undefined on cancel. */
export function UserMaterialForm(props: {
  readonly initialCategory: MaterialCategory;
  readonly onDone: (m: Material | undefined) => void;
}) {
  const { t } = useTranslation();
  const add = useCatalogueStore((s) => s.addUserMaterial);
  const [category, setCategory] = useState(props.initialCategory);
  const [values, setValues] = useState<Record<FormKey, string>>(
    () => Object.fromEntries(FORM_KEYS.map((k) => [k, ''])) as Record<FormKey, string>,
  );
  const [error, setError] = useState(false);
  const save = () => {
    const m = userMaterialFromForm(values, category);
    if (!m) return setError(true);
    props.onDone(add(m));
  };
  return (
    <div
      className="mb-3 rounded border border-sky-300 bg-sky-50 p-2"
      data-testid="user-material-form"
    >
      <h4 className="mb-2 font-semibold">{t('userMaterial.title')}</h4>
      <Field label={t('picker.category')}>
        <CategorySelect value={category} onChange={setCategory} />
      </Field>
      {FORM_KEYS.map((k) => (
        <Field key={k} label={t(`userMaterial.${k}`)}>
          <input
            className={inputClass}
            value={values[k]}
            data-testid={`user-material-${k}`}
            onChange={(e) => setValues({ ...values, [k]: e.target.value })}
          />
        </Field>
      ))}
      {error && <p className="mb-2 text-xs text-red-700">{t('userMaterial.invalid')}</p>}
      <div className="flex gap-2">
        <button type="button" className="rounded bg-sky-600 px-3 py-1 text-white" onClick={save}>
          {t('userMaterial.save')}
        </button>
        <button
          type="button"
          className="rounded border px-3 py-1"
          onClick={() => props.onDone(undefined)}
        >
          {t('userMaterial.cancel')}
        </button>
      </div>
    </div>
  );
}

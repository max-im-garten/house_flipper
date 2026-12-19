import { MATERIAL_CATEGORIES, type MaterialCategory } from '@hf/materials-db';
import { useTranslation } from 'react-i18next';
import { inputClass } from '../inspector/fields';

/** Material category dropdown; with `allowAll` an empty option means "all categories". */
export function CategorySelect<T extends MaterialCategory | ''>(props: {
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly allowAll?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <select
      className={inputClass}
      aria-label={t('picker.category')}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as T)}
    >
      {props.allowAll && <option value="">{t('picker.all')}</option>}
      {MATERIAL_CATEGORIES.map((c) => (
        <option key={c} value={c}>
          {t(`category.${c}`)}
        </option>
      ))}
    </select>
  );
}

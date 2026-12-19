import type { Material } from '@hf/materials-db';
import { useTranslation } from 'react-i18next';
import { fmt } from './format';

const MAX_HITS = 60;

/** Result list of the material picker. */
export function MaterialHits(props: {
  readonly hits: readonly Material[];
  readonly onPick: (m: Material) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <p className="mt-1 text-xs text-slate-500">{t('picker.hits', { n: props.hits.length })}</p>
      <ul className="max-h-60 overflow-y-auto">
        {props.hits.slice(0, MAX_HITS).map((m) => (
          <li key={m.id}>
            <button
              type="button"
              className="w-full rounded px-1 py-0.5 text-left hover:bg-sky-100"
              data-testid="material-hit"
              onClick={() => props.onPick(m)}
            >
              <span className="block">{m.name_de}</span>
              <span className="block text-xs text-slate-500">
                {t(`materialKind.${m.kind}`)} ·{' '}
                {m.lambda_W_mK !== undefined
                  ? t('picker.lambda', { v: fmt(m.lambda_W_mK, 3) })
                  : t('picker.noLambda', { v: fmt(m.sd_m ?? 0, 2) })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

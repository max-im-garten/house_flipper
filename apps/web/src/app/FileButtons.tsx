import { useTranslation } from 'react-i18next';
import { loadDemo, openFile, saveFile } from './fileActions';

const plain = 'rounded px-3 py-1 text-sm hover:bg-slate-200';

/** Load the demo house, open / save .hfp project files. Results are shown as toasts. */
export function FileButtons() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={plain} data-testid="demo-load" onClick={loadDemo}>
        {t('demo.load')}
      </button>
      <button type="button" className={plain} onClick={() => void openFile()}>
        {t('file.open')}
      </button>
      <button
        type="button"
        className="rounded bg-primary px-3 py-1 text-sm text-white hover:bg-primary-strong"
        onClick={() => void saveFile()}
      >
        {t('file.save')}
      </button>
    </div>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { openProjectFile, saveProjectFile } from '../persistence/fileIO';
import { useProjectStore } from '../state/projectStore';

/** Save / open .hfp project files. Errors are shown inline in German via i18n. */
export function FileButtons() {
  const { t } = useTranslation();
  const [message, setMessage] = useState<string | null>(null);

  const save = async () => {
    const project = useProjectStore.getState().history.present;
    const result = await saveProjectFile(project, project.name);
    setMessage(result === 'saved' ? t('file.saved') : null);
  };

  const open = async () => {
    const result = await openProjectFile();
    if (result === 'cancelled') return;
    if (result.ok) {
      useProjectStore.getState().loadProject(result.project);
      setMessage(t('file.opened'));
    } else {
      setMessage(t(`file.error.${result.error.code}`));
    }
  };

  return (
    <div className="flex items-center gap-2">
      {message && (
        <span className="text-xs text-slate-500" data-testid="file-message">
          {message}
        </span>
      )}
      <button
        type="button"
        className="rounded px-3 py-1 text-sm hover:bg-slate-200"
        onClick={() => void open()}
      >
        {t('file.open')}
      </button>
      <button
        type="button"
        className="rounded bg-sky-600 px-3 py-1 text-sm text-white hover:bg-sky-700"
        onClick={() => void save()}
      >
        {t('file.save')}
      </button>
    </div>
  );
}

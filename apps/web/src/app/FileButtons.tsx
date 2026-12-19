import { useTranslation } from 'react-i18next';
import { buildDemoHouse } from '../demo/demoHouse';
import { openProjectFile, saveProjectFile } from '../persistence/fileIO';
import { useProjectStore } from '../state/projectStore';
import { notify, notifyUndoable } from '../ui/toastStore';

/** Load the demo house, open / save .hfp project files. Results are shown as toasts. */
export function FileButtons() {
  const { t } = useTranslation();

  const save = async () => {
    const project = useProjectStore.getState().history.present;
    const result = await saveProjectFile(project, project.name);
    if (result === 'saved') notify(t('file.saved'));
  };

  const open = async () => {
    const result = await openProjectFile();
    if (result === 'cancelled') return;
    if (result.ok) {
      useProjectStore.getState().loadProject(result.project);
      notify(t('file.opened'));
    } else {
      notify(t(`file.error.${result.error.code}`), 'error');
    }
  };

  const loadDemo = () => {
    useProjectStore.getState().replaceProject(buildDemoHouse((key) => t(key)));
    notifyUndoable(t('demo.loaded'));
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="rounded px-3 py-1 text-sm hover:bg-slate-200"
        onClick={loadDemo}
      >
        {t('demo.load')}
      </button>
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

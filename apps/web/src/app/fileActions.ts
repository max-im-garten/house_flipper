import { buildDemoHouse } from '../demo/demoHouse';
import { i18n } from '../i18n/setup';
import { openProjectFile, saveProjectFile } from '../persistence/fileIO';
import { useProjectStore } from '../state/projectStore';
import { notify, notifyUndoable } from '../ui/toastStore';

const t = (key: string) => i18n.t(key);

export async function saveFile(): Promise<void> {
  const project = useProjectStore.getState().history.present;
  if ((await saveProjectFile(project, project.name)) === 'saved') notify(t('file.saved'));
}

export async function openFile(): Promise<void> {
  const result = await openProjectFile();
  if (result === 'cancelled') return;
  if (result.ok) {
    useProjectStore.getState().loadProject(result.project);
    notify(t('file.opened'));
  } else notify(t(`file.error.${result.error.code}`), 'error');
}

/** Replaces the project with the demo house as one undo step. */
export function loadDemo(): void {
  useProjectStore.getState().replaceProject(buildDemoHouse(t));
  notifyUndoable(t('demo.loaded'));
}

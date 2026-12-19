import { parseProject, serializeProject, type ParseResult, type Project } from '@hf/model';
import { HFP_TYPES, isAbort, type FsAccessWindow } from './fsAccess';

const fsWindow = (): FsAccessWindow => window as unknown as FsAccessWindow;

export function downloadText(text: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Saves the project as `.hfp`. Uses a native save dialog where available, else a download. */
export async function saveProjectFile(
  project: Project,
  suggestedName: string,
): Promise<'saved' | 'cancelled'> {
  const text = serializeProject(project);
  const fileName = suggestedName.endsWith('.hfp') ? suggestedName : `${suggestedName}.hfp`;
  const { showSaveFilePicker } = fsWindow();
  if (!showSaveFilePicker) {
    downloadText(text, fileName);
    return 'saved';
  }
  try {
    const handle = await showSaveFilePicker.call(window, {
      suggestedName: fileName,
      types: HFP_TYPES,
    });
    const writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
    return 'saved';
  } catch (e) {
    if (isAbort(e)) return 'cancelled';
    throw e;
  }
}

function pickFileViaInput(): Promise<File | 'cancelled'> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.hfp,application/json';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? 'cancelled'));
    input.addEventListener('cancel', () => resolve('cancelled'));
    input.click();
  });
}

async function pickFile(): Promise<File | 'cancelled'> {
  const { showOpenFilePicker } = fsWindow();
  if (!showOpenFilePicker) return pickFileViaInput();
  try {
    const [handle] = await showOpenFilePicker.call(window, { types: HFP_TYPES, multiple: false });
    return handle ? await handle.getFile() : 'cancelled';
  } catch (e) {
    if (isAbort(e)) return 'cancelled';
    throw e;
  }
}

/** Lets the user pick an `.hfp` file and parses it. */
export async function openProjectFile(): Promise<ParseResult | 'cancelled'> {
  const file = await pickFile();
  if (file === 'cancelled') return 'cancelled';
  return parseProject(await file.text());
}

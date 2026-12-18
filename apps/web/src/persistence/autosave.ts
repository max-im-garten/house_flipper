import { del, get, set } from 'idb-keyval';
import { parseProject, serializeProject, type Project } from '@hf/model';

const AUTOSAVE_KEY = 'house-flipper:autosave';

export async function saveAutosave(project: Project): Promise<void> {
  await set(AUTOSAVE_KEY, serializeProject(project));
}

/** The last autosaved project, or undefined if none exists or the data is corrupt. */
export async function loadAutosave(): Promise<Project | undefined> {
  const text: unknown = await get(AUTOSAVE_KEY);
  if (typeof text !== 'string') return undefined;
  const result = parseProject(text);
  if (!result.ok) {
    console.warn('Ignoring corrupt autosave:', result.error.code, result.error.detail);
    return undefined;
  }
  return result.project;
}

export async function clearAutosave(): Promise<void> {
  await del(AUTOSAVE_KEY);
}

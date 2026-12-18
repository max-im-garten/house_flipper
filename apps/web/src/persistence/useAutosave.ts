import { useEffect } from 'react';
import type { Project } from '@hf/model';
import { saveAutosave } from './autosave';

/** Saves the project to IndexedDB `delayMs` after the last change. */
export function useAutosave(project: Project, delayMs = 1000): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      saveAutosave(project).catch((e: unknown) => console.warn('Autosave failed:', e));
    }, delayMs);
    return () => clearTimeout(timer);
  }, [project, delayMs]);
}

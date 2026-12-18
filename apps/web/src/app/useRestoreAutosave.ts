import { useEffect, useState } from 'react';
import { loadAutosave } from '../persistence/autosave';
import { useAutosave } from '../persistence/useAutosave';
import { useProjectStore } from '../state/projectStore';

/**
 * Restores the last autosaved project on startup, then keeps autosaving changes.
 * Autosave starts only after the restore attempt so the default project can't overwrite it.
 */
export function useRestoreAutosave(): boolean {
  const [ready, setReady] = useState(false);
  const project = useProjectStore((s) => s.history.present);
  useEffect(() => {
    let cancelled = false;
    void loadAutosave().then((saved) => {
      if (cancelled) return;
      if (saved) useProjectStore.getState().loadProject(saved);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useAutosave(project, 1000, ready);
  return ready;
}

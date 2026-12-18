import type { Storey } from '@hf/model';
import { useEffect } from 'react';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';

/** Frames the active storey whenever a whole project is loaded (file, autosave, demo house). */
export function useFitOnLoad(fitTo: (storey: Storey) => void) {
  const epoch = useProjectStore((s) => s.projectEpoch);
  useEffect(() => {
    if (epoch === 0) return;
    const storey = selectActiveStorey(useProjectStore.getState());
    if (storey) fitTo(storey);
  }, [epoch, fitTo]);
}

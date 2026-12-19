import type { StoreyId } from '@hf/model';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore } from './projectStore';

/** Highlighted parts of one storey: the single selection plus the element multi-selection. */
export interface Highlight {
  /** Wall and opening ids (both are globally unique). */
  readonly ids: ReadonlySet<string>;
  readonly floor: boolean;
  readonly ceiling: boolean;
  readonly roof: boolean;
}

export function useHighlight(storeyId: StoreyId): Highlight {
  const { selection, elementSelection } = useProjectStore(
    useShallow((s) => ({ selection: s.selection, elementSelection: s.elementSelection })),
  );
  return useMemo(() => {
    const ids = new Set<string>();
    if (selection?.kind === 'wall' || selection?.kind === 'opening') ids.add(selection.id);
    const slots = new Set<string>();
    for (const ref of elementSelection) {
      if (ref.storeyId !== storeyId) continue;
      if (ref.type === 'wall') ids.add(ref.wallId);
      else if (ref.type === 'opening') ids.add(ref.openingId);
      else slots.add(ref.type);
    }
    return {
      ids,
      floor: slots.has('floor'),
      ceiling: slots.has('ceiling'),
      roof: slots.has('roof'),
    };
  }, [selection, elementSelection, storeyId]);
}

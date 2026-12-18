import { detectRooms, type DetectedRoom } from '@hf/geometry';
import type { Storey } from '@hf/model';
import { useMemo } from 'react';

/** Detected rooms of a storey, recomputed only when the storey changes. */
export function useRooms(storey: Storey | undefined): readonly DetectedRoom[] {
  return useMemo(() => (storey ? detectRooms(storey) : []), [storey]);
}

import { elementRefKey, type ElementRef } from './elementRef';

/** The selection list with `ref` added, or removed if it is already in it. */
export function toggled(list: readonly ElementRef[], ref: ElementRef): readonly ElementRef[] {
  const key = elementRefKey(ref);
  return list.some((r) => elementRefKey(r) === key)
    ? list.filter((r) => elementRefKey(r) !== key)
    : [...list, ref];
}

/** Keys of the selected elements, for highlighting. */
export const selectionKeys = (list: readonly ElementRef[]): ReadonlySet<string> =>
  new Set(list.map(elementRefKey));

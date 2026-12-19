import type { Opening } from '@hf/model';

/** Effective U of an opening: manual value, else the catalogue window's Uw. */
export function effectiveOpeningU(
  o: Opening,
  uw: (id: string) => number | undefined,
): number | undefined {
  return o.U_W_m2K ?? (o.windowId === undefined ? undefined : uw(o.windowId));
}

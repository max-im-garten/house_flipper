import type { ElementLoss } from '@hf/energy';
import {
  wallLength,
  type ConstructionId,
  type ElementKind,
  type Project,
  type Storey,
  type StoreyId,
} from '@hf/model';
import { elementConstruction } from '../constructions/constructionCommands';
import { elementRefKey, type ElementRef } from '../state/elementRef';

/** List groups of the "Bauteile" tab, in display order. */
export type ElementGroupKind =
  'exteriorWall' | 'interiorWall' | 'window' | 'door' | 'floor' | 'ceiling' | 'roof';

const GROUP_ORDER: readonly ElementGroupKind[] = [
  'exteriorWall',
  'interiorWall',
  'window',
  'door',
  'floor',
  'ceiling',
  'roof',
];

export interface RowConstruction {
  readonly kind: ElementKind;
  /** The construction in effect (own or default), if any. */
  readonly id: ConstructionId | undefined;
  readonly name: string | undefined;
  /** True if the element uses the default of its kind. */
  readonly isDefault: boolean;
}

export interface ElementRow {
  readonly ref: ElementRef;
  readonly key: string;
  /** Outward compass direction of envelope walls and openings. */
  readonly azimuth_deg: number | undefined;
  /** Walls: length of the drawn line. */
  readonly length_m: number | undefined;
  /** Openings: width × height. */
  readonly size_m: { readonly width: number; readonly height: number } | undefined;
  /** Envelope area (from the energy analysis). */
  readonly area_m2: number | undefined;
  readonly construction: RowConstruction | undefined;
  /** Openings: catalogue window id. */
  readonly windowId: string | undefined;
  /** From the energy analysis; undefined for elements outside the thermal envelope. */
  readonly U_W_m2K: number | undefined;
  readonly H_W_K: number | undefined;
}

export interface ElementGroup {
  readonly storeyId: StoreyId;
  readonly storeyName: string;
  readonly kind: ElementGroupKind;
  readonly rows: readonly ElementRow[];
}

function row(
  project: Project,
  ref: ElementRef,
  loss: ElementLoss | undefined,
  extra: Partial<ElementRow>,
): ElementRow {
  const info = ref.type === 'opening' ? undefined : elementConstruction(project, ref);
  return {
    ref,
    key: elementRefKey(ref),
    azimuth_deg: loss?.azimuth_deg,
    length_m: undefined,
    size_m: undefined,
    area_m2: loss?.area_m2,
    windowId: undefined,
    U_W_m2K: loss?.U_W_m2K,
    H_W_K: loss?.H_W_K,
    construction: info && {
      kind: info.kind,
      id: info.construction?.id,
      name: info.construction?.name,
      isDefault: info.ownId === undefined,
    },
    ...extra,
  };
}

function storeyRows(
  project: Project,
  storey: Storey,
  isTop: boolean,
  lossOf: (key: string) => ElementLoss | undefined,
): Map<ElementGroupKind, ElementRow[]> {
  const groups = new Map<ElementGroupKind, ElementRow[]>();
  const push = (kind: ElementGroupKind, ref: ElementRef, extra: Partial<ElementRow> = {}) => {
    const list = groups.get(kind) ?? [];
    list.push(row(project, ref, lossOf(elementRefKey(ref)), extra));
    groups.set(kind, list);
  };
  const storeyId = storey.id;
  for (const wall of Object.values(storey.walls)) {
    push(
      wall.kind === 'exterior' ? 'exteriorWall' : 'interiorWall',
      {
        type: 'wall',
        storeyId,
        wallId: wall.id,
      },
      { length_m: wallLength(storey, wall.id) },
    );
  }
  for (const o of Object.values(storey.openings)) {
    push(
      o.kind,
      { type: 'opening', storeyId, openingId: o.id },
      {
        size_m: { width: o.width_m, height: o.height_m },
        windowId: o.windowId,
      },
    );
  }
  push('floor', { type: 'floor', storeyId });
  if (isTop) push('ceiling', { type: 'ceiling', storeyId });
  if (storey.roof) push('roof', { type: 'roof', storeyId });
  return groups;
}

/** Sorts envelope elements by direction (N → E → S → W), the rest after them. */
const byDirection = (a: ElementRow, b: ElementRow): number =>
  (a.azimuth_deg ?? 999) - (b.azimuth_deg ?? 999);

/** All elements of the building grouped per storey and kind, with construction and losses. */
export function elementGroups(
  project: Project,
  losses: readonly ElementLoss[],
): readonly ElementGroup[] {
  const byKey = new Map(losses.map((l) => [l.key, l]));
  const out: ElementGroup[] = [];
  project.storeys.forEach((storey, i) => {
    const groups = storeyRows(project, storey, i === project.storeys.length - 1, (k) =>
      byKey.get(k),
    );
    for (const kind of GROUP_ORDER) {
      const rows = groups.get(kind);
      if (rows?.length)
        out.push({
          storeyId: storey.id,
          storeyName: storey.name,
          kind,
          rows: rows.sort(byDirection),
        });
    }
  });
  return out;
}

/** Number of elements per construction id (each construction's users, defaults included). */
export function constructionUsage(
  groups: readonly ElementGroup[],
): ReadonlyMap<string, ElementRef[]> {
  const usage = new Map<string, ElementRef[]>();
  for (const g of groups)
    for (const r of g.rows) {
      const id = r.construction?.id;
      if (id) usage.set(id, [...(usage.get(id) ?? []), r.ref]);
    }
  return usage;
}

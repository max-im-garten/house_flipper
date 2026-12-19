import { produce } from 'immer';
import type { Construction, ConstructionId, ElementKind, Layer } from './constructionTypes';
import { newId } from './ids';
import type { Project, Storey, Wall } from './types';

/** Adds a construction (a fresh id is assigned). */
export function addConstruction(
  project: Project,
  c: Omit<Construction, 'id'>,
): { project: Project; id: ConstructionId } {
  const id = newId<'Construction'>();
  const next = produce(project, (p) => {
    p.constructions[id] = { ...c, id, layers: [...c.layers] };
  });
  return { project: next, id };
}

export function updateConstruction(
  project: Project,
  id: ConstructionId,
  patch: Partial<Pick<Construction, 'name' | 'layers' | 'referenceIndex'>>,
): Project {
  return produce(project, (p) => {
    const c = p.constructions[id];
    if (!c) return;
    if (patch.name !== undefined) c.name = patch.name;
    if (patch.layers !== undefined) c.layers = [...patch.layers];
    if (patch.referenceIndex !== undefined) c.referenceIndex = patch.referenceIndex;
  });
}

/** Removes a construction, every reference to it (elements fall back to the defaults) and the measures that use it. */
export function removeConstruction(project: Project, id: ConstructionId): Project {
  return produce(project, (p) => {
    delete p.constructions[id];
    p.measures = p.measures.filter(
      (m) => m.action.type !== 'construction' || m.action.constructionId !== id,
    );
    for (const kind of Object.keys(p.defaultConstructions) as ElementKind[]) {
      if (p.defaultConstructions[kind] === id) delete p.defaultConstructions[kind];
    }
    for (const s of p.storeys) {
      if (s.floorConstructionId === id) delete s.floorConstructionId;
      if (s.ceilingConstructionId === id) delete s.ceilingConstructionId;
      if (s.roof?.constructionId === id) delete s.roof.constructionId;
      for (const w of Object.values(s.walls)) if (w.constructionId === id) delete w.constructionId;
    }
  });
}

export function setDefaultConstruction(
  project: Project,
  kind: ElementKind,
  id: ConstructionId | undefined,
): Project {
  return produce(project, (p) => {
    if (id === undefined || !p.constructions[id]) delete p.defaultConstructions[kind];
    else p.defaultConstructions[kind] = id;
  });
}

/** Element whose construction can be overridden. */
export type ConstructionTarget =
  | { readonly type: 'wall'; readonly wall: Wall }
  | { readonly type: 'floor'; readonly storey: Storey }
  | { readonly type: 'ceiling'; readonly storey: Storey }
  | { readonly type: 'roof'; readonly storey: Storey };

/** The element kind whose default applies to a target. */
export function elementKindOf(project: Project, target: ConstructionTarget): ElementKind {
  switch (target.type) {
    case 'wall':
      return target.wall.kind === 'exterior' ? 'exteriorWall' : 'interiorWall';
    case 'floor':
      return project.storeys[0]?.id === target.storey.id ? 'groundFloor' : 'intermediateFloor';
    case 'ceiling':
      return 'topCeiling';
    case 'roof':
      return 'roof';
  }
}

/** The element's own construction id, if it has one. */
export function ownConstructionId(target: ConstructionTarget): ConstructionId | undefined {
  switch (target.type) {
    case 'wall':
      return target.wall.constructionId;
    case 'floor':
      return target.storey.floorConstructionId;
    case 'ceiling':
      return target.storey.ceilingConstructionId;
    case 'roof':
      return target.storey.roof?.constructionId;
  }
}

/** The construction that applies to an element: its own, else the default for its kind. */
export function resolveConstruction(
  project: Project,
  target: ConstructionTarget,
): Construction | undefined {
  const own = ownConstructionId(target);
  const id = own ?? project.defaultConstructions[elementKindOf(project, target)];
  return id === undefined ? undefined : project.constructions[id];
}

/** Total thickness of a construction's layers. */
export const constructionThickness_m = (c: Construction): number =>
  c.layers.reduce((sum, l) => sum + l.thickness_m, 0);

/** Sets or clears (undefined) the own construction of a storey's floor, ceiling or roof. */
export function setStoreyConstruction(
  storey: Storey,
  slot: 'floor' | 'ceiling' | 'roof',
  id: ConstructionId | undefined,
): Storey {
  return produce(storey, (s) => {
    if (slot === 'roof') {
      if (!s.roof) return;
      if (id === undefined) delete s.roof.constructionId;
      else s.roof.constructionId = id;
      return;
    }
    const key = slot === 'floor' ? 'floorConstructionId' : 'ceilingConstructionId';
    if (id === undefined) delete s[key];
    else s[key] = id;
  });
}

/** Pure helpers on layer lists (inside → outside). Out-of-range indices leave the list unchanged. */
export function insertLayer(layers: readonly Layer[], index: number, layer: Layer): Layer[] {
  const i = Math.max(0, Math.min(layers.length, index));
  return [...layers.slice(0, i), layer, ...layers.slice(i)];
}

export function removeLayer(layers: readonly Layer[], index: number): Layer[] {
  return layers.filter((_, i) => i !== index);
}

export function moveLayer(layers: readonly Layer[], from: number, to: number): Layer[] {
  const item = layers[from];
  if (item === undefined || to < 0 || to >= layers.length) return [...layers];
  const rest = removeLayer(layers, from);
  return insertLayer(rest, to, item);
}

export function replaceLayer(layers: readonly Layer[], index: number, layer: Layer): Layer[] {
  return layers.map((l, i) => (i === index ? layer : l));
}

import {
  addStoreyOnTop,
  canRedo,
  canUndo,
  commit,
  copyExteriorWalls,
  createHistory,
  createProject,
  findStorey,
  redo,
  undo,
  updateStorey,
  type CornerId,
  type History,
  type OpeningId,
  type Project,
  type RoomMetaId,
  type Storey,
  type StoreyId,
  type Vec2,
  type WallId,
  type WallKind,
} from '@hf/model';
import { syncWallLayout } from '@hf/geometry';
import { create } from 'zustand';
import { i18n } from '../i18n/setup';

export type Tool = 'select' | 'wall' | 'room' | 'window' | 'door';

export type ViewMode = '2d' | '3d' | 'split';

/** Cross-section chart: temperature and dew point over thickness, or the Glaser diagram over sd. */
export type SectionView = 'temperature' | 'glaser';

/** Which storeys the 3D view shows: all, up to the active one, or a horizontal section through it. */
export type View3DScope = 'all' | 'upToActive' | 'section';

/** Right-hand panel: properties of the selection, or the building's energy balance. */
export type PanelTab = 'selection' | 'energy';

export type Selection =
  | { readonly kind: 'wall'; readonly id: WallId }
  | { readonly kind: 'corner'; readonly id: CornerId }
  | { readonly kind: 'opening'; readonly id: OpeningId }
  | { readonly kind: 'room'; readonly key: string; readonly metaId: RoomMetaId | undefined }
  | null;

/** In-progress wall drawing: start point of the current segment and a typed length. */
export interface Drawing {
  readonly from: Vec2 | null;
  readonly typed: string;
}

export const IDLE_DRAWING: Drawing = { from: null, typed: '' };

interface ProjectState {
  readonly history: History<Project>;
  readonly activeStoreyId: StoreyId;
  readonly tool: Tool;
  readonly wallKind: WallKind;
  readonly selection: Selection;
  readonly drawing: Drawing;
  readonly viewMode: ViewMode;
  readonly view3dScope: View3DScope;
  readonly sectionView: SectionView;
  readonly setSectionView: (view: SectionView) => void;
  readonly panelTab: PanelTab;
  readonly setPanelTab: (tab: PanelTab) => void;
  /** Incremented whenever the whole project is replaced, so views can re-frame it. */
  readonly projectEpoch: number;
  readonly setViewMode: (mode: ViewMode) => void;
  readonly setView3DScope: (scope: View3DScope) => void;
  /** Applies a change to the project as one undo step. */
  readonly apply: (fn: (p: Project) => Project) => void;
  /** Applies a change to the active storey as one undo step. */
  readonly applyToStorey: (fn: (s: Storey) => Storey) => void;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly setTool: (tool: Tool) => void;
  readonly setWallKind: (kind: WallKind) => void;
  readonly select: (selection: Selection) => void;
  readonly setDrawing: (drawing: Drawing) => void;
  readonly setActiveStorey: (id: StoreyId) => void;
  /** Adds a storey on top; optionally with the exterior walls of the current top storey. */
  readonly addStorey: (copyExterior: boolean) => void;
  /** Replaces the whole project (open file / restore autosave); clears undo history. */
  readonly loadProject: (project: Project) => void;
  /** Replaces the whole project as one undo step (e.g. loading the demo house). */
  readonly replaceProject: (project: Project) => void;
}

function newDefaultProject(): Project {
  return createProject(i18n.t('defaults.projectName'), i18n.t('defaults.groundFloor'));
}

function firstStoreyId(project: Project): StoreyId {
  const first = project.storeys[0];
  if (!first) throw new Error('Project without storeys');
  return first.id;
}

const initialProject = newDefaultProject();

/**
 * Every model change goes through here: wall thicknesses and side widths follow from the
 * constructions and the room side (same undo step as the change itself).
 */
const commitSynced = (history: History<Project>, project: Project): History<Project> =>
  commit(history, syncWallLayout(project));

export const useProjectStore = create<ProjectState>()((set, get) => ({
  history: createHistory(initialProject),
  activeStoreyId: firstStoreyId(initialProject),
  tool: 'wall',
  wallKind: 'exterior',
  selection: null,
  drawing: IDLE_DRAWING,
  viewMode: 'split',
  view3dScope: 'all',
  sectionView: 'temperature',
  setSectionView: (sectionView) => set({ sectionView }),
  panelTab: 'selection',
  setPanelTab: (panelTab) => set({ panelTab }),
  projectEpoch: 0,
  setViewMode: (viewMode) => set({ viewMode }),
  setView3DScope: (view3dScope) => set({ view3dScope }),
  apply: (fn) => set((s) => ({ history: commitSynced(s.history, fn(s.history.present)) })),
  applyToStorey: (fn) => get().apply((p) => updateStorey(p, get().activeStoreyId, fn)),
  undo: () => set((s) => withValidStorey({ history: undo(s.history), selection: null }, s)),
  redo: () => set((s) => withValidStorey({ history: redo(s.history), selection: null }, s)),
  setTool: (tool) => set({ tool, selection: null, drawing: IDLE_DRAWING }),
  setWallKind: (wallKind) => set({ wallKind }),
  select: (selection) => set(selection ? { selection, panelTab: 'selection' } : { selection }),
  setDrawing: (drawing) => set({ drawing }),
  setActiveStorey: (activeStoreyId) =>
    set({ activeStoreyId, selection: null, drawing: IDLE_DRAWING }),
  addStorey: (copyExterior) => {
    const { history } = get();
    const top = history.present.storeys[history.present.storeys.length - 1];
    const name = i18n.t('defaults.upperFloor', { n: history.present.storeys.length });
    const added = addStoreyOnTop(history.present, name);
    const project =
      copyExterior && top
        ? updateStorey(added.project, added.storeyId, (s) => copyExteriorWalls(top, s))
        : added.project;
    set({
      history: commitSynced(history, project),
      activeStoreyId: added.storeyId,
      selection: null,
      drawing: IDLE_DRAWING,
    });
  },
  loadProject: (project) =>
    set((s) => ({
      history: createHistory(syncWallLayout(project)),
      activeStoreyId: firstStoreyId(project),
      selection: null,
      drawing: IDLE_DRAWING,
      projectEpoch: s.projectEpoch + 1,
    })),
  replaceProject: (project) =>
    set((s) => ({
      history: commitSynced(s.history, project),
      activeStoreyId: firstStoreyId(project),
      selection: null,
      drawing: IDLE_DRAWING,
      projectEpoch: s.projectEpoch + 1,
    })),
}));

/** After undo/redo the active storey may no longer exist; fall back to the first one. */
function withValidStorey(
  next: { history: History<Project>; selection: Selection },
  prev: ProjectState,
): Partial<ProjectState> {
  const exists = findStorey(next.history.present, prev.activeStoreyId);
  return exists ? next : { ...next, activeStoreyId: firstStoreyId(next.history.present) };
}

export const selectProject = (s: ProjectState): Project => s.history.present;

export const selectActiveStorey = (s: ProjectState): Storey | undefined =>
  findStorey(s.history.present, s.activeStoreyId);

export const selectCanUndo = (s: ProjectState): boolean => canUndo(s.history);
export const selectCanRedo = (s: ProjectState): boolean => canRedo(s.history);

/** The storey directly below the active one (shown as underlay), if any. */
export const selectStoreyBelow = (s: ProjectState): Storey | undefined => {
  const storeys = s.history.present.storeys;
  const index = storeys.findIndex((st) => st.id === s.activeStoreyId);
  return index > 0 ? storeys[index - 1] : undefined;
};

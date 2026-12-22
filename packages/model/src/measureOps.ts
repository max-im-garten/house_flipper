import { setStoreyConstruction } from './constructionOps';
import { newId } from './ids';
import { updateHeatingSystem } from './energyOps';
import type { Measure, MeasureAction, MeasureId, MeasureTarget } from './measureTypes';
import { setOpeningThermal } from './openingOps';
import { updateStorey } from './projectOps';
import type { Project } from './types';
import { setWallConstruction } from './wallOps';

export function addMeasure(
  project: Project,
  m: Omit<Measure, 'id'>,
): { project: Project; id: MeasureId } {
  const id = newId<'Measure'>();
  return { project: { ...project, measures: [...project.measures, { ...m, id }] }, id };
}

export function updateMeasure(
  project: Project,
  id: MeasureId,
  patch: Partial<Omit<Measure, 'id'>>,
): Project {
  return {
    ...project,
    measures: project.measures.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  };
}

export function removeMeasure(project: Project, id: MeasureId): Project {
  return { ...project, measures: project.measures.filter((m) => m.id !== id) };
}

function applyTo(
  project: Project,
  t: MeasureTarget,
  action: Exclude<MeasureAction, { type: 'heating' }>,
): Project {
  return updateStorey(project, t.storeyId, (s) => {
    if (action.type === 'window')
      return t.type === 'opening'
        ? setOpeningThermal(s, t.openingId, {
            ...('windowId' in action ? { windowId: action.windowId } : {}),
            ...('U_W_m2K' in action ? { U_W_m2K: action.U_W_m2K } : {}),
          })
        : s;
    if (!project.constructions[action.constructionId]) return s;
    if (t.type === 'wall') return setWallConstruction(s, t.wallId, action.constructionId);
    return t.type === 'opening' ? s : setStoreyConstruction(s, t.type, action.constructionId);
  });
}

/**
 * The building after all enabled measures, in list order (a later measure wins on the same
 * element). Targets that no longer exist are skipped. The measures themselves are kept.
 */
export function applyMeasures(project: Project): Project {
  let p = project;
  for (const m of project.measures) {
    if (!m.enabled) continue;
    if (m.action.type === 'heating') p = applyHeating(p, m.action);
    else for (const t of m.targets) p = applyTo(p, t, m.action);
  }
  return p;
}

function applyHeating(project: Project, a: Extract<MeasureAction, { type: 'heating' }>): Project {
  const h = project.energy.heating;
  return updateHeatingSystem(project, {
    ...(a.generator === undefined ? {} : { generator: { kind: a.generator } }),
    ...(a.flowTemp_C === undefined ? {} : { flowTemp_C: a.flowTemp_C }),
    ...(a.returnTemp_C === undefined ? {} : { returnTemp_C: a.returnTemp_C }),
    hydraulicallyBalanced: a.hydraulicallyBalanced ?? h.hydraulicallyBalanced,
  });
}

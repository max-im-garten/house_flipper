import { produce, type Draft } from 'immer';
import { describe, expect, it } from 'vitest';
import { PROJECT_SCHEMA_VERSION } from './types';
import { DEFAULT_ENERGY_SETTINGS } from './energyTypes';
import { parseProject, serializeProject, type ParseErrorCode } from './serialization';
import { addStoreyOnTop, createProject, updateStorey } from './projectOps';
import { addRoomMeta } from './roomOps';
import { rect, storeyWithLoop } from './testing';
import type { CornerId, Project, Wall } from './types';
import type { ConstructionId } from './constructionTypes';
import { addConstruction, setDefaultConstruction } from './constructionOps';
import { addWall } from './wallOps';

function sampleProject(): Project {
  const base = createProject('Haus', 'EG');
  const { project, storeyId } = addStoreyOnTop(base, 'OG');
  const eg = base.storeys[0];
  if (!eg) throw new Error('no storey');
  let withWalls = updateStorey(project, eg.id, () => storeyWithLoop(rect(8, 6)));
  withWalls = updateStorey(
    withWalls,
    storeyId,
    (s) =>
      addRoomMeta(
        addWall(s, { x: 0, y: 0 }, { x: 4, y: 0 }, { thickness_m: 0.2, kind: 'interior' }).storey,
        { x: 1, y: 1 },
        'Bad',
        'bathroom',
      ).storey,
  );
  return withWalls;
}

const envelope = (project: unknown, version = 1): string =>
  JSON.stringify({
    format: 'house-flipper-project',
    schemaVersion: version,
    savedAt: 'x',
    project,
  });

function errorCode(
  text: string,
  options?: Parameters<typeof parseProject>[1],
): ParseErrorCode | 'ok' {
  const r = parseProject(text, options);
  return r.ok ? 'ok' : r.error.code;
}

const mutate = (recipe: (draft: Draft<Project>) => void): Project =>
  produce(sampleProject(), recipe);

const firstWall = (draft: Draft<Project>): Draft<Wall> =>
  Object.values(draft.storeys[0]!.walls)[0]!;

describe('project serialization', () => {
  it('round-trips a project', () => {
    const project = sampleProject();
    const text = serializeProject(project, new Date('2026-01-02T03:04:05Z'));
    expect(text).toContain('"savedAt": "2026-01-02T03:04:05.000Z"');
    const result = parseProject(text);
    expect(result).toEqual({ ok: true, project });
  });

  it('reports invalid-json', () => {
    expect(errorCode('{nope')).toBe('invalid-json');
  });

  it('reports wrong-format', () => {
    expect(errorCode('{"hello":1}')).toBe('wrong-format');
    expect(errorCode('[]')).toBe('wrong-format');
  });

  it('reports unsupported-version for newer files and missing migrations', () => {
    expect(errorCode(envelope(sampleProject(), PROJECT_SCHEMA_VERSION + 1))).toBe(
      'unsupported-version',
    );
    expect(errorCode(envelope(sampleProject(), 0))).toBe('unsupported-version');
  });

  it('reports invalid-structure', () => {
    expect(errorCode(envelope(mutate((p) => void (p.storeys = []))))).toBe('invalid-structure');
    expect(errorCode(envelope(mutate((p) => void (firstWall(p).thickness_m = 0))))).toBe(
      'invalid-structure',
    );
    expect(errorCode(envelope(mutate((p) => void (p.storeys[0]!.height_m = -1))))).toBe(
      'invalid-structure',
    );
    const badUse = mutate((p) => {
      const room = Object.values(p.storeys[1]!.rooms)[0]!;
      (room as { use: string }).use = 'dungeon';
    });
    expect(errorCode(envelope(badUse))).toBe('invalid-structure');
  });

  it('reports broken-reference', () => {
    const missing = mutate((p) => void (firstWall(p).endId = 'ghost' as CornerId));
    expect(errorCode(envelope(missing))).toBe('broken-reference');

    const same = mutate((p) => {
      const w = firstWall(p);
      w.endId = w.startId;
    });
    expect(errorCode(envelope(same))).toBe('broken-reference');

    const wrongKey = mutate((p) => {
      const corners = p.storeys[0]!.corners;
      const [k, v] = Object.entries(corners)[0]!;
      delete corners[k as CornerId];
      corners['other-key' as CornerId] = v;
    });
    expect(errorCode(envelope(wrongKey))).toBe('broken-reference');
  });

  it('applies injected migrations in order', () => {
    const { name, ...rest } = sampleProject();
    const old = { ...rest, schemaVersion: PROJECT_SCHEMA_VERSION - 1, title: name };
    const migrations = {
      [PROJECT_SCHEMA_VERSION - 1]: (raw: unknown) => {
        const { title, ...rest } = raw as { title: string; schemaVersion: number };
        return { ...rest, name: title, schemaVersion: PROJECT_SCHEMA_VERSION };
      },
    };
    const result = parseProject(envelope(old, PROJECT_SCHEMA_VERSION - 1), { migrations });
    expect(result.ok && result.project.name).toBe('Haus');
  });

  it('migrates version 1 files (no openings, no roof) to the current version', () => {
    const v1 = {
      ...sampleProject(),
      schemaVersion: 1,
      storeys: sampleProject().storeys.map(({ openings, roof, ...s }) => s),
    };
    const result = parseProject(envelope(v1, 1));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project.schemaVersion).toBe(PROJECT_SCHEMA_VERSION);
      expect(result.project.storeys.every((s) => s.roof === null)).toBe(true);
      expect(result.project.storeys.every((s) => Object.keys(s.openings).length === 0)).toBe(true);
    }
  });

  it('migrates version 3 files (no energy settings) to the defaults', () => {
    const { energy, ...v3 } = sampleProject();
    const result = parseProject(envelope({ ...v3, schemaVersion: 3 }, 3));
    expect(result.ok && result.project.energy).toEqual(DEFAULT_ENERGY_SETTINGS);
  });

  it('migrates version 2 files (no constructions) to version 3', () => {
    const { constructions, defaultConstructions, energy, ...v2 } = sampleProject();
    const result = parseProject(envelope({ ...v2, schemaVersion: 2 }, 2));
    expect(result.ok && result.project.constructions).toEqual({});
    expect(result.ok && result.project.defaultConstructions).toEqual({});
  });

  it('round-trips constructions and element references', () => {
    const { project: p, id } = addConstruction(sampleProject(), {
      name: 'AW',
      kind: 'exteriorWall',
      layers: [
        { materialId: 'brick', thickness_m: 0.24 },
        {
          materialId: 'mw',
          thickness_m: 0.16,
          inhomogeneous: { materialId: 'wood', fraction: 0.1 },
        },
        { materialId: 'air-still', thickness_m: 0.04, ventilation: 'wellVentilated' },
      ],
    });
    const withDefault = setDefaultConstruction(p, 'exteriorWall', id);
    const linked = produce(withDefault, (d) => {
      firstWall(d).constructionId = id;
      d.storeys[0]!.floorConstructionId = id;
    });
    expect(parseProject(serializeProject(linked))).toEqual({ ok: true, project: linked });
  });

  it('rejects references to missing constructions and invalid layers', () => {
    const ghost = 'ghost' as ConstructionId;
    const badWall = mutate((p) => void (firstWall(p).constructionId = ghost));
    expect(errorCode(envelope(badWall, PROJECT_SCHEMA_VERSION))).toBe('broken-reference');
    const badDefault = mutate((p) => void (p.defaultConstructions.roof = ghost));
    expect(errorCode(envelope(badDefault, PROJECT_SCHEMA_VERSION))).toBe('broken-reference');
    const { project: p } = addConstruction(sampleProject(), {
      name: 'x',
      kind: 'roof',
      layers: [
        { materialId: 'a', thickness_m: 0.1, inhomogeneous: { materialId: 'b', fraction: 1 } },
      ],
    });
    expect(errorCode(envelope(p, PROJECT_SCHEMA_VERSION))).toBe('invalid-structure');
  });
});

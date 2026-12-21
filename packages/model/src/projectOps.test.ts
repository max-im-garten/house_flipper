import { describe, expect, it } from 'vitest';
import { addStoreyOnTop, createProject, removeStorey, renameProject } from './projectOps';

describe('project ops', () => {
  it('stacks storeys by elevation', () => {
    const p0 = createProject('Haus', 'EG');
    const { project } = addStoreyOnTop(p0, 'OG');
    expect(project.storeys.map((s) => s.elevation_m)).toEqual([0, 2.75]);
  });

  it('never removes the last storey', () => {
    const p = createProject('Haus', 'EG');
    expect(removeStorey(p, p.storeys[0]!.id)).toBe(p);
  });
});

describe('renameProject', () => {
  it('trims the name and ignores blank input', () => {
    const p = createProject('Haus', 'EG');
    expect(renameProject(p, '  Altbau Müller ').name).toBe('Altbau Müller');
    expect(renameProject(p, '   ')).toBe(p);
  });
});

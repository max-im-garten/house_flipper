import { createProject, rect, storeyWithLoop } from '@hf/model';
import { beforeEach, describe, expect, it } from 'vitest';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';
import { centerOnWall, placeOpening, wallTargetAt } from './openingTool';

describe('wallTargetAt', () => {
  const house = storeyWithLoop(rect(10, 8));

  it('finds the wall under the pointer and the position along it', () => {
    const t = wallTargetAt(house, { x: 3, y: 0.15 }, 0.05)!;
    expect(house.walls[t.wallId]).toBeDefined();
    expect(t.center_m === 3 || t.center_m === 7).toBe(true); // depends on wall direction
  });

  it('returns undefined away from walls', () => {
    expect(wallTargetAt(house, { x: 5, y: 4 }, 0.05)).toBeUndefined();
  });

  it('projects a dragged pointer onto the wall', () => {
    const t = wallTargetAt(house, { x: 3, y: 0 }, 0.05)!;
    const c = centerOnWall(house, t.wallId, { x: 4, y: 1 })!;
    expect(Math.abs(c - t.center_m)).toBeCloseTo(1);
  });
});

describe('placeOpening', () => {
  beforeEach(() => {
    const project = createProject('Test', 'EG');
    const storey = storeyWithLoop(rect(10, 8));
    useProjectStore
      .getState()
      .loadProject({ ...project, storeys: [{ ...storey, id: project.storeys[0]!.id }] });
  });

  it('places a window as one undo step', () => {
    const storey = selectActiveStorey(useProjectStore.getState())!;
    const target = wallTargetAt(storey, { x: 5, y: 0 }, 0.05)!;
    expect(placeOpening('window', target)).toBe(true);
    expect(Object.keys(selectActiveStorey(useProjectStore.getState())!.openings)).toHaveLength(1);
    useProjectStore.getState().undo();
    expect(Object.keys(selectActiveStorey(useProjectStore.getState())!.openings)).toHaveLength(0);
  });

  it('refuses a second opening at the same place', () => {
    const storey = selectActiveStorey(useProjectStore.getState())!;
    const target = wallTargetAt(storey, { x: 5, y: 0 }, 0.05)!;
    placeOpening('window', target);
    expect(placeOpening('door', target)).toBe(false);
  });
});

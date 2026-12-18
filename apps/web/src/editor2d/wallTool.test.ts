import { beforeEach, describe, expect, it } from 'vitest';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';
import { wallCancel, wallClick, wallConfirmTyped, wallType } from './wallTool';
import type { SnapResult } from './snapping';
import { createProject } from '@hf/model';

const at = (x: number, y: number, kind: SnapResult['kind'] = 'grid'): SnapResult => ({
  point: { x, y },
  kind,
  guides: [],
});

const storey = () => selectActiveStorey(useProjectStore.getState())!;
const wallCount = () => Object.keys(storey().walls).length;

describe('wall tool', () => {
  beforeEach(() => useProjectStore.getState().loadProject(createProject('Test', 'EG')));

  it('draws a closed rectangle by clicking, ending on the start corner', () => {
    wallClick(at(0, 0));
    wallClick(at(10, 0));
    wallClick(at(10, 8));
    wallClick(at(0, 8));
    wallClick(at(0, 0, 'corner'));
    expect(wallCount()).toBe(4);
    expect(useProjectStore.getState().drawing.from).toBeNull();
  });

  it('places a corner at a typed length in the cursor direction', () => {
    wallClick(at(0, 0));
    for (const key of '5,24') wallType(key);
    wallConfirmTyped({ x: 3, y: 0 });
    const xs = Object.values(storey().corners).map((c) => c.x);
    expect(Math.max(...xs)).toBeCloseTo(5.24);
    expect(useProjectStore.getState().drawing.from).toEqual({ x: 5.24, y: 0 });
  });

  it('accepts cm lengths', () => {
    wallClick(at(0, 0));
    for (const key of '250cm') wallType(key);
    wallConfirmTyped({ x: 0, y: 1 });
    expect(useProjectStore.getState().drawing.from?.y).toBeCloseTo(2.5);
  });

  it('esc clears typed text first, then ends the chain', () => {
    wallClick(at(0, 0));
    wallType('3');
    expect(wallCancel()).toBe(true);
    expect(useProjectStore.getState().drawing).toEqual({ from: { x: 0, y: 0 }, typed: '' });
    expect(wallCancel()).toBe(true);
    expect(useProjectStore.getState().drawing.from).toBeNull();
    expect(wallCancel()).toBe(false);
  });

  it('is one undo step per wall', () => {
    wallClick(at(0, 0));
    wallClick(at(4, 0));
    wallClick(at(4, 3));
    useProjectStore.getState().undo();
    expect(wallCount()).toBe(1);
  });
});

describe('wall tool on an upper storey', () => {
  beforeEach(() => useProjectStore.getState().loadProject(createProject('Test', 'EG')));

  it('does not end the chain on a corner of the storey below', () => {
    wallClick(at(0, 0));
    wallClick(at(10, 0, 'underlay'));
    expect(useProjectStore.getState().drawing.from).toEqual({ x: 10, y: 0 });
  });
});

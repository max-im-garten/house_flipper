import { createProject, rect, storeyWithLoop } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { boundsKey, buildingBounds, framing } from './buildingBounds';

describe('buildingBounds', () => {
  it('is undefined for an empty project', () => {
    expect(buildingBounds(createProject('P', 'EG'))).toBeUndefined();
  });

  it('maps plan y to −z and spans the storey height', () => {
    const p = createProject('P', 'EG');
    const project = { ...p, storeys: [{ ...storeyWithLoop(rect(10, 8)) }] };
    const b = buildingBounds(project)!;
    expect(b.min).toEqual([0, 0, -8]);
    expect(b.max).toEqual([10, 2.75, -0]);
    expect(boundsKey(b)).toBe('0,0,-8,10,3,0');
  });

  it('frames the building centre', () => {
    const f = framing({ min: [0, 0, -8], max: [10, 3, 0] }, 45);
    expect(f.target).toEqual([5, 1.5, -4]);
    expect(f.position[1]).toBeGreaterThan(f.target[1]);
  });
});

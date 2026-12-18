import { createStorey, rect, storeyWithLoop } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { snapPoint } from './snapping';

const opts = { tolerance_m: 0.2, grid_m: 0.05 };

describe('snapPoint', () => {
  const house = storeyWithLoop(rect(10, 8));

  it('snaps to an existing corner within tolerance', () => {
    const r = snapPoint(house, { x: 10.1, y: 7.9 }, opts);
    expect(r).toMatchObject({ kind: 'corner', point: { x: 10, y: 8 } });
  });

  it('aligns with corner coordinates', () => {
    const r = snapPoint(house, { x: 10.12, y: 12 }, opts);
    expect(r.kind).toBe('align');
    expect(r.point.x).toBe(10);
  });

  it('snaps the direction to 15° steps and the length to the grid', () => {
    const empty = createStorey('EG', 0);
    const r = snapPoint(empty, { x: 5.02, y: 0.1 }, { ...opts, from: { x: 0, y: 0 } });
    expect(r.kind).toBe('angle');
    expect(r.point.x).toBeCloseTo(5);
    expect(r.point.y).toBeCloseTo(0);
  });

  it('snaps onto a wall', () => {
    const r = snapPoint(house, { x: 4.33, y: 0.1 }, opts);
    expect(r).toMatchObject({ kind: 'wall', point: { y: 0 } });
  });

  it('falls back to the grid', () => {
    const empty = createStorey('EG', 0);
    const r = snapPoint(empty, { x: 1.234, y: 2.271 }, opts);
    expect(r.kind).toBe('grid');
    expect(r.point.x).toBeCloseTo(1.25);
    expect(r.point.y).toBeCloseTo(2.25);
  });
});

describe('snapPoint while dragging a corner', () => {
  it('ignores the dragged corner and its walls', () => {
    const house = storeyWithLoop(rect(10, 8));
    const dragged = Object.values(house.corners).find((c) => c.x === 10 && c.y === 8)!;
    const r = snapPoint(house, { x: 10.05, y: 8.05 }, { ...opts, ignoreCornerId: dragged.id });
    expect(r.kind).not.toBe('corner');
  });
});

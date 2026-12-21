import { addOpening, rect, storeyWithLoop, type Storey, type WallId } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { ARROW_DIRECTIONS, nextTarget, nudgeSelection, tabTargets } from './canvasKeys';

const house = storeyWithLoop(rect(10, 8));
const southWall = (s: Storey): WallId =>
  Object.values(s.walls).find((w) => s.corners[w.startId]!.y === 0 && s.corners[w.endId]!.y === 0)!
    .id;

describe('canvas keys', () => {
  it('nudges a corner by the step in the arrow direction (plan y up)', () => {
    const corner = Object.values(house.corners).find((c) => c.x === 0 && c.y === 0)!;
    const moved = nudgeSelection(
      house,
      { kind: 'corner', id: corner.id },
      ARROW_DIRECTIONS.ArrowUp!,
      0.1,
    )!;
    expect(moved.corners[corner.id]).toMatchObject({ x: 0, y: 0.1 });
  });

  it('moves a wall with both its corners', () => {
    const id = southWall(house);
    const moved = nudgeSelection(house, { kind: 'wall', id }, ARROW_DIRECTIONS.ArrowDown!, 0.01)!;
    const w = moved.walls[id]!;
    expect(moved.corners[w.startId]!.y).toBeCloseTo(-0.01);
    expect(moved.corners[w.endId]!.y).toBeCloseTo(-0.01);
  });

  it('moves an opening only along its wall', () => {
    const wall = southWall(house);
    const { storey, id } = addOpening(house, wall, 'window', 3);
    const sel = { kind: 'opening', id: id! } as const;
    const startToEnd = Math.sign(storey.corners[storey.walls[wall]!.endId]!.x);
    const along = nudgeSelection(storey, sel, ARROW_DIRECTIONS.ArrowRight!, 0.1)!;
    expect(along.openings[id!]!.center_m).toBeCloseTo(3 + 0.1 * startToEnd);
    expect(nudgeSelection(storey, sel, ARROW_DIRECTIONS.ArrowUp!, 0.1)).toBeUndefined();
  });

  it('ignores a selection that cannot move', () => {
    expect(nudgeSelection(house, null, ARROW_DIRECTIONS.ArrowUp!, 0.1)).toBeUndefined();
  });

  it('steps through rooms, walls and openings and leaves past either end', () => {
    const targets = tabTargets(house, []);
    expect(targets).toHaveLength(4);
    expect(nextTarget(targets, null, false)).toEqual(targets[0]);
    expect(nextTarget(targets, null, true)).toEqual(targets[3]);
    expect(nextTarget(targets, targets[1]!, false)).toEqual(targets[2]);
    expect(nextTarget(targets, targets[3]!, false)).toBeNull();
    expect(nextTarget(targets, targets[0]!, true)).toBeNull();
  });
});

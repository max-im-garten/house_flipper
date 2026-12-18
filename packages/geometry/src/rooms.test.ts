import {
  addRoomMeta,
  addWall,
  EXTERIOR,
  INTERIOR,
  rect,
  storeyWithLoop,
  vec,
  type Storey,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { area_m2 } from './polygon';
import { detectRooms, roomAt } from './rooms';
import { pointInPolygon } from './pointInPolygon';

const H = 0.365 / 2;
const empty = (): Storey => storeyWithLoop([]);
const wall = (s: Storey, a: [number, number], b: [number, number], p = INTERIOR): Storey =>
  addWall(s, vec(...a), vec(...b), p).storey;
const houseWithRoom = (): Storey => storeyWithLoop(rect(10, 8));
const sortedNet = (s: Storey): number[] =>
  detectRooms(s)
    .map((r) => r.netArea_m2)
    .sort((a, b) => a - b);

describe('detectRooms', () => {
  it('returns nothing for an empty storey', () => {
    expect(detectRooms(empty())).toEqual([]);
  });

  it('detects a single rectangle', () => {
    const rooms = detectRooms(houseWithRoom());
    expect(rooms).toHaveLength(1);
    const room = rooms[0];
    expect(room?.grossArea_m2).toBeCloseTo(80, 4);
    expect(room?.netArea_m2).toBeCloseTo(9.635 * 7.635, 4);
    expect(room?.netPerimeter_m).toBeCloseTo(2 * (9.635 + 7.635), 4);
    expect(room?.wallIds).toHaveLength(4);
    expect(room?.holes).toEqual([]);
  });

  it('splits a rectangle with an interior wall', () => {
    const s = wall(houseWithRoom(), [4, 0], [4, 8]);
    const left = (4 - 0.1825 - 0.0575) * 7.635;
    const right = (10 - 4 - 0.0575 - 0.1825) * 7.635;
    const nets = sortedNet(s);
    expect(nets).toHaveLength(2);
    expect(nets[0]).toBeCloseTo(Math.min(left, right), 4);
    expect(nets[1]).toBeCloseTo(Math.max(left, right), 4);
  });

  it('handles an L-shaped plan', () => {
    const pts = [vec(0, 0), vec(6, 0), vec(6, 3), vec(3, 3), vec(3, 6), vec(0, 6)];
    const rooms = detectRooms(storeyWithLoop(pts));
    expect(rooms).toHaveLength(1);
    expect(rooms[0]?.grossArea_m2).toBeCloseTo(27, 6);
    // rectilinear mitre offset: A - P*h + (convex - reflex) * h^2
    expect(rooms[0]?.netArea_m2).toBeCloseTo(27 - 24 * H + 4 * H * H, 6);
    expect(rooms[0]?.netPerimeter_m).toBeCloseTo(24 - 8 * H, 6);
  });

  it('handles a T-shaped plan', () => {
    const pts = [
      vec(0, 0),
      vec(9, 0),
      vec(9, 3),
      vec(6, 3),
      vec(6, 6),
      vec(3, 6),
      vec(3, 3),
      vec(0, 3),
    ];
    const rooms = detectRooms(storeyWithLoop(pts));
    expect(rooms).toHaveLength(1);
    expect(rooms[0]?.netArea_m2).toBeCloseTo(36 - 30 * H + 4 * H * H, 6);
  });

  it('subtracts a dangling stub wall from the room', () => {
    const s = wall(houseWithRoom(), [5, 0], [5, 3]);
    const rooms = detectRooms(s);
    expect(rooms).toHaveLength(1);
    expect(rooms[0]?.netArea_m2).toBeCloseTo(9.635 * 7.635 - 0.115 * (3 - H), 4);
    const inner = rooms[0]?.inner ?? [];
    expect(area_m2(inner)).toBeCloseTo(9.635 * 7.635 - 0.115 * (3 - H), 4);
  });

  it('handles a wall continuing straight through a T-junction', () => {
    const s = wall(wall(houseWithRoom(), [0, 4], [10, 4]), [5, 4], [5, 8]);
    expect(sortedNet(s)).toHaveLength(3);
    const total = sortedNet(s).reduce((a, b) => a + b, 0);
    // 9.635 x 7.635 minus the horizontal wall and the vertical wall segment
    expect(total).toBeCloseTo(9.635 * 7.635 - 9.635 * 0.115 - 0.115 * (4 - 0.0575 - H), 4);
  });

  it('inserts a step when collinear walls have different thickness', () => {
    const edges: [number, number, number, number, typeof EXTERIOR][] = [
      [0, 0, 5, 0, EXTERIOR],
      [5, 0, 10, 0, INTERIOR],
      [10, 0, 10, 8, EXTERIOR],
      [10, 8, 0, 8, EXTERIOR],
      [0, 8, 0, 0, EXTERIOR],
    ];
    const s = edges.reduce((acc, [x0, y0, x1, y1, p]) => wall(acc, [x0, y0], [x1, y1], p), empty());
    const rooms = detectRooms(s);
    expect(rooms).toHaveLength(1);
    expect(rooms[0]?.netArea_m2).toBeCloseTo(9.635 * 7.635 + 0.125 * (10 - H - 5), 4);
  });

  it('detects two disconnected buildings', () => {
    const a = storeyWithLoop(rect(4, 4));
    const s = rect(3, 3, 10, 0).reduce((acc, p, i, pts) => {
      const q = pts[(i + 1) % pts.length] ?? p;
      return addWall(acc, p, q, EXTERIOR).storey;
    }, a);
    const nets = sortedNet(s);
    expect(nets).toHaveLength(2);
    expect(nets[0]).toBeCloseTo((3 - 0.365) ** 2, 4);
    expect(nets[1]).toBeCloseTo((4 - 0.365) ** 2, 4);
    expect(detectRooms(s).every((r) => r.holes.length === 0)).toBe(true);
  });

  it('finds no room for a lone dangling wall', () => {
    expect(detectRooms(wall(empty(), [0, 0], [3, 0]))).toEqual([]);
  });

  it('treats a free-standing loop as a hole plus its own room', () => {
    const shaft = rect(2, 2, 4, 3);
    const s = shaft.reduce((acc, p, i, pts) => {
      const q = pts[(i + 1) % pts.length] ?? p;
      return addWall(acc, p, q, INTERIOR).storey;
    }, houseWithRoom());
    const rooms = detectRooms(s);
    expect(rooms).toHaveLength(2);
    const outer = rooms.find((r) => r.grossArea_m2 > 50);
    const inside = rooms.find((r) => r.grossArea_m2 < 10);
    expect(outer?.holes).toHaveLength(1);
    expect(outer?.grossArea_m2).toBeCloseTo(80 - 4, 6);
    expect(outer?.netArea_m2).toBeCloseTo(9.635 * 7.635 - 2.115 ** 2, 4);
    expect(inside?.netArea_m2).toBeCloseTo(1.885 ** 2, 4);
    expect(inside?.holes).toEqual([]);
    expect(outer && pointInPolygon(outer.labelPoint, outer.holes[0] ?? [])).toBe(false);
    expect(outer && pointInPolygon(outer.labelPoint, outer.inner)).toBe(true);
  });

  it('places the label point inside a U-shaped room', () => {
    const pts = [
      vec(0, 0),
      vec(9, 0),
      vec(9, 6),
      vec(6, 6),
      vec(6, 2),
      vec(3, 2),
      vec(3, 6),
      vec(0, 6),
    ];
    const room = detectRooms(storeyWithLoop(pts))[0];
    expect(room && pointInPolygon(room.labelPoint, room.inner)).toBe(true);
  });

  it('matches room metadata by anchor', () => {
    const base = wall(houseWithRoom(), [4, 0], [4, 8]);
    const { storey, id } = addRoomMeta(base, vec(7, 4), 'Wohnen', 'living');
    const rooms = detectRooms(storey);
    expect(rooms.filter((r) => r.metaId === id)).toHaveLength(1);
    expect(rooms.find((r) => r.metaId === id)?.netArea_m2).toBeGreaterThan(40);
    expect(rooms.filter((r) => r.metaId === undefined)).toHaveLength(1);
  });

  it('keeps room keys stable when another room is edited', () => {
    const base = wall(houseWithRoom(), [4, 0], [4, 8]);
    const before = detectRooms(base);
    const left = before.find((r) => r.centerline.every((p) => p.x <= 4));
    const after = detectRooms(wall(base, [10, 4], [7, 4]));
    expect(left).toBeDefined();
    expect(after.map((r) => r.key)).toContain(left?.key);
    expect(after.find((r) => r.key === left?.key)?.netArea_m2).toBeCloseTo(
      left?.netArea_m2 ?? 0,
      6,
    );
  });
});

describe('roomAt', () => {
  const rooms = detectRooms(
    rect(2, 2, 4, 3).reduce(
      (acc, p, i, pts) => addWall(acc, p, pts[(i + 1) % pts.length] ?? p, INTERIOR).storey,
      houseWithRoom(),
    ),
  );

  it('finds the room containing a point', () => {
    expect(roomAt(rooms, vec(1, 1))?.grossArea_m2).toBeCloseTo(76, 6);
  });

  it('returns the inner room for a point inside the hole', () => {
    expect(roomAt(rooms, vec(5, 4))?.grossArea_m2).toBeCloseTo(4, 6);
  });

  it('returns undefined outside any room or inside a wall', () => {
    expect(roomAt(rooms, vec(-3, 1))).toBeUndefined();
    expect(roomAt(rooms, vec(0, 4))).toBeUndefined();
  });
});

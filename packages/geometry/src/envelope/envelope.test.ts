import {
  addOpening,
  addWall,
  createStorey,
  INTERIOR,
  rect,
  setRoof,
  storeyWithLoop,
  type Storey,
} from '@hf/model';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SLAB_THICKNESS_M } from '../mesh/storeyMeshes';
import { storeyRoof } from '../roof/storeyRoof';
import { buildingEnvelope } from './buildingEnvelope';
import type { Surface } from './envelopeTypes';
import { roomEnvelopes } from './roomEnvelope';

// 10 × 8 m centre lines, 36.5 cm exterior walls, storey height 2.75 m.
// Outer dimensions 10.365 × 8.365 m, clear dimensions 9.635 × 7.635 m.
const OUT_W = 10.365;
const OUT_D = 8.365;
const IN_W = 9.635;
const IN_D = 7.635;
const H = 2.75;

const box = (): Storey => storeyWithLoop(rect(10, 8));
const sum = (s: readonly Surface[]) => s.reduce((a, x) => a + x.area_m2, 0);
const ofKind = (s: readonly Surface[], kind: Surface['kind']) => s.filter((x) => x.kind === kind);

function withSouthWindow(storey: Storey): Storey {
  const south = Object.values(storey.walls).find((w) => {
    const a = storey.corners[w.startId];
    const b = storey.corners[w.endId];
    return a && b && a.y === 0 && b.y === 0;
  });
  if (!south) throw new Error('no south wall');
  return addOpening(storey, south.id, 'window', 5).storey;
}

describe('buildingEnvelope', () => {
  it('measures a single-storey box in external dimensions', () => {
    const env = buildingEnvelope([box()]);
    // Walls: 2 · (10.365 + 8.365) · 2.75 = 103.0075 m²
    expect(sum(ofKind(env.surfaces, 'wall'))).toBeCloseTo(2 * (OUT_W + OUT_D) * H, 6);
    expect(sum(ofKind(env.surfaces, 'floor'))).toBeCloseTo(OUT_W * OUT_D, 6);
    expect(ofKind(env.surfaces, 'floor')[0]?.other).toEqual({ type: 'ground' });
    expect(ofKind(env.surfaces, 'ceiling')[0]?.other).toEqual({ type: 'unheated' });
    expect(env.heatedVolume_m3).toBeCloseTo(OUT_W * OUT_D * H, 3);
  });

  it('gives walls their compass orientation and deducts windows', () => {
    const env = buildingEnvelope([withSouthWindow(box())]);
    const azimuths = ofKind(env.surfaces, 'wall').map((w) => w.azimuth_deg);
    expect([...azimuths].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([0, 90, 180, 270]);
    const window = ofKind(env.surfaces, 'window')[0];
    expect(window?.azimuth_deg).toBe(180);
    expect(window?.area_m2).toBeCloseTo(1.01 * 1.385, 9);
    const south = ofKind(env.surfaces, 'wall').find((w) => w.azimuth_deg === 180);
    expect(south?.area_m2).toBeCloseTo(OUT_W * H - 1.01 * 1.385, 6);
  });

  it('puts a gable roof on the top storey: sloped area and volume under the roof', () => {
    const attic = setRoof(box(), {
      type: 'gable',
      pitch_deg: 45,
      ridgeAngle_deg: 0,
      eavesHeight_m: 1,
      overhang_m: 0,
    });
    const env = buildingEnvelope([attic]);
    const roofs = ofKind(env.surfaces, 'roof');
    // Uniform pitch: sloped area = plan area / cos 45°.
    expect(sum(roofs)).toBeCloseTo((OUT_W * OUT_D) / Math.cos(Math.PI / 4), 6);
    expect(ofKind(env.surfaces, 'ceiling')).toHaveLength(0);
    // Gable prism: plan area · (eaves + (ridge − eaves) / 2), sampled on a grid (< 1 %).
    const ridge = storeyRoof(attic)?.ridgeHeight_m ?? 0;
    const prism = OUT_W * OUT_D * (1 + (ridge - 1) / 2);
    expect(Math.abs(env.heatedVolume_m3 - prism) / prism).toBeLessThan(0.01);
  });
});

describe('roomEnvelopes', () => {
  it('measures a room in clear dimensions with a slab above', () => {
    const [room] = roomEnvelopes([withSouthWindow(box())]);
    const clear = H - DEFAULT_SLAB_THICKNESS_M;
    expect(room?.netFloorArea_m2).toBeCloseTo(IN_W * IN_D, 6);
    expect(room?.volume_m3).toBeCloseTo(IN_W * IN_D * clear, 3);
    const walls = ofKind(room?.surfaces ?? [], 'wall');
    const windows = ofKind(room?.surfaces ?? [], 'window');
    expect(sum(walls) + sum(windows)).toBeCloseTo(2 * (IN_W + IN_D) * clear, 6);
    expect(windows[0]?.azimuth_deg).toBe(180);
    expect(walls.every((w) => w.other.type === 'outdoor')).toBe(true);
  });

  it('links two rooms through their shared interior wall', () => {
    const storey = addWall(box(), { x: 4, y: 0 }, { x: 4, y: 8 }, INTERIOR).storey;
    const rooms = roomEnvelopes([storey]);
    expect(rooms).toHaveLength(2);
    const [a, b] = rooms;
    const shared = ofKind(a?.surfaces ?? [], 'wall').filter((w) => w.other.type === 'room');
    expect(shared).toHaveLength(1);
    expect(shared[0]?.other).toEqual({ type: 'room', storeyId: storey.id, roomKey: b?.roomKey });
    // Clear wall length 8 − 2 · 0.1825 = 7.635 m.
    expect(shared[0]?.area_m2).toBeCloseTo(IN_D * (H - DEFAULT_SLAB_THICKNESS_M), 6);
  });

  it('links rooms above and below; the ground floor sits on the ground', () => {
    const ground = box();
    const upper = { ...storeyWithLoop(rect(10, 8)), elevation_m: H, id: createStorey('OG', H).id };
    const [g, u] = roomEnvelopes([ground, upper]);
    const floor = (r: typeof g) => ofKind(r?.surfaces ?? [], 'floor')[0]?.other;
    const ceiling = (r: typeof g) => ofKind(r?.surfaces ?? [], 'ceiling')[0]?.other;
    expect(floor(g)).toEqual({ type: 'ground' });
    expect(ceiling(g)).toEqual({ type: 'room', storeyId: upper.id, roomKey: u?.roomKey });
    expect(floor(u)).toEqual({ type: 'room', storeyId: ground.id, roomKey: g?.roomKey });
    expect(ceiling(u)).toEqual({ type: 'unheated' });
  });
});

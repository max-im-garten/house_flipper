import { createStorey } from './projectOps';
import type { Storey } from './types';
import { addWall, type WallProps } from './wallOps';
import type { Vec2 } from './vec2';

export const EXTERIOR: WallProps = { thickness_m: 0.365, kind: 'exterior' };
export const INTERIOR: WallProps = { thickness_m: 0.115, kind: 'interior' };

/** Test helper: a storey with a closed loop of walls through the given points. */
export function storeyWithLoop(points: readonly Vec2[], props: WallProps = EXTERIOR): Storey {
  let storey = createStorey('EG', 0);
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] ?? p;
    storey = addWall(storey, p, q, props).storey;
  });
  return storey;
}

export const rect = (w: number, h: number, x = 0, y = 0): Vec2[] => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];

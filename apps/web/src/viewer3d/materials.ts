import { DoubleSide, MeshStandardMaterial, type Plane } from 'three';

/** Shared materials (created once). Clipping planes are set per frame by the section view. */
export const MATERIALS = {
  exteriorWall: new MeshStandardMaterial({ color: '#e7e2d6', roughness: 0.9 }),
  interiorWall: new MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.9 }),
  selected: new MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 }),
  slab: new MeshStandardMaterial({ color: '#b8b2a7', roughness: 1 }),
  roof: new MeshStandardMaterial({ color: '#a4472f', roughness: 0.8, side: DoubleSide }),
  glass: new MeshStandardMaterial({
    color: '#9cc9e8',
    transparent: true,
    opacity: 0.45,
    roughness: 0.1,
    side: DoubleSide,
  }),
  door: new MeshStandardMaterial({ color: '#8a5a33', roughness: 0.8, side: DoubleSide }),
} as const;

export function setClipping(planes: Plane[]): void {
  for (const m of Object.values(MATERIALS)) m.clippingPlanes = planes;
}

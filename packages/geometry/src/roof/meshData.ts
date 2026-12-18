/** Triangle mesh in world coordinates (z up). Vertices are not shared across differently oriented faces. */
export interface MeshData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
}

export type Vec3 = readonly [number, number, number];

export interface MeshBuilder {
  /** Adds a planar convex polygon given counter-clockwise as seen from the outside (fan triangulation). */
  addFace(points: readonly Vec3[]): void;
  build(): MeshData;
}

/** Normal of a planar polygon from Newell's method (counter-clockwise = pointing at the viewer). */
function newellNormal(points: readonly Vec3[]): Vec3 {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  });
  const len = Math.hypot(nx, ny, nz);
  return len < 1e-12 ? [0, 0, 0] : [nx / len, ny / len, nz / len];
}

export function createMeshBuilder(): MeshBuilder {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  return {
    addFace(points) {
      if (points.length < 3) return;
      const n = newellNormal(points);
      if (n[0] === 0 && n[1] === 0 && n[2] === 0) return;
      const base = positions.length / 3;
      for (const p of points) {
        positions.push(p[0], p[1], p[2]);
        normals.push(n[0], n[1], n[2]);
      }
      for (let i = 1; i < points.length - 1; i++) indices.push(base, base + i, base + i + 1);
    },
    build: () => ({
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      indices: Uint32Array.from(indices),
    }),
  };
}

import type { Vec2 } from '@hf/model';
import earcut from 'earcut';

export interface MeshData {
  /** xyz triplets, z up, metres. Vertices are NOT shared between faces of different orientation (flat shading). */
  readonly positions: Float32Array;
  /** xyz unit normals, one per vertex. */
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
}

export type Vec3 = readonly [number, number, number];

const MIN_NORMAL_LENGTH = 1e-12;

/** Collects triangles and orients each one so that it faces a given hint direction. */
export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];

  /** Adds a triangle; winding is flipped if needed so its normal points towards `hint`. Degenerate triangles are dropped. */
  triangle(a: Vec3, b: Vec3, c: Vec3, hint: Vec3): void {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    const nx = u[1] * v[2] - u[2] * v[1];
    const ny = u[2] * v[0] - u[0] * v[2];
    const nz = u[0] * v[1] - u[1] * v[0];
    const len = Math.hypot(nx, ny, nz);
    if (len < MIN_NORMAL_LENGTH) return;
    const flip = nx * hint[0] + ny * hint[1] + nz * hint[2] < 0;
    const [p, q] = flip ? [c, b] : [b, c];
    const s = flip ? -1 / len : 1 / len;
    for (const point of [a, p, q]) {
      this.positions.push(point[0], point[1], point[2]);
      this.normals.push(nx * s, ny * s, nz * s);
    }
  }

  /** Adds a planar convex quad a-b-c-d as two triangles. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, hint: Vec3): void {
    this.triangle(a, b, c, hint);
    this.triangle(a, c, d, hint);
  }

  /** Triangulates a simple 2D polygon (earcut) and maps every vertex to 3D. */
  polygon(points: readonly Vec2[], to3d: (p: Vec2) => Vec3, hint: Vec3): void {
    const flat = points.flatMap((p) => [p.x, p.y]);
    const tri = earcut(flat);
    for (let i = 0; i + 2 < tri.length; i += 3) {
      const a = points[tri[i] ?? -1];
      const b = points[tri[i + 1] ?? -1];
      const c = points[tri[i + 2] ?? -1];
      if (a && b && c) this.triangle(to3d(a), to3d(b), to3d(c), hint);
    }
  }

  build(): MeshData {
    const count = this.positions.length / 3;
    const indices = new Uint32Array(count);
    for (let i = 0; i < count; i++) indices[i] = i;
    return {
      positions: Float32Array.from(this.positions),
      normals: Float32Array.from(this.normals),
      indices,
    };
  }
}

/** Merges meshes into one (indices are re-based). */
export function mergeMeshes(meshes: readonly MeshData[]): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (const m of meshes) {
    const base = positions.length / 3;
    positions.push(...m.positions);
    normals.push(...m.normals);
    for (const i of m.indices) indices.push(base + i);
  }
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    indices: Uint32Array.from(indices),
  };
}

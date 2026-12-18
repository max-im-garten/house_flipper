import type { MeshData } from './meshData';

/** Signed volume by the divergence theorem (sum of tetrahedra to the origin). */
export function meshVolume_m3(mesh: MeshData): number {
  const p = mesh.positions;
  let sum = 0;
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const [i, j, k] = [mesh.indices[t] ?? 0, mesh.indices[t + 1] ?? 0, mesh.indices[t + 2] ?? 0];
    const [ax, ay, az] = [p[3 * i] ?? 0, p[3 * i + 1] ?? 0, p[3 * i + 2] ?? 0];
    const [bx, by, bz] = [p[3 * j] ?? 0, p[3 * j + 1] ?? 0, p[3 * j + 2] ?? 0];
    const [cx, cy, cz] = [p[3 * k] ?? 0, p[3 * k + 1] ?? 0, p[3 * k + 2] ?? 0];
    sum += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return sum;
}

export function boundingBox(mesh: MeshData): { min: number[]; max: number[] } {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  mesh.positions.forEach((v, i) => {
    const axis = i % 3;
    min[axis] = Math.min(min[axis] ?? v, v);
    max[axis] = Math.max(max[axis] ?? v, v);
  });
  return { min, max };
}

/** Throws unless normals are unit length and indices are in range. */
export function assertWellFormed(mesh: MeshData): void {
  const count = mesh.positions.length / 3;
  if (mesh.normals.length !== mesh.positions.length) throw new Error('normals length');
  for (const i of mesh.indices) if (i >= count) throw new Error('index out of range');
  for (let v = 0; v < count; v++) {
    const len = Math.hypot(
      mesh.normals[3 * v] ?? 0,
      mesh.normals[3 * v + 1] ?? 0,
      mesh.normals[3 * v + 2] ?? 0,
    );
    if (Math.abs(len - 1) > 1e-5) throw new Error(`normal ${v} has length ${len}`);
  }
}

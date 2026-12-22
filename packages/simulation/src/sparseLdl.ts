/**
 * Sparse LDLᵀ factorisation of a symmetric positive definite matrix (Golub & Van Loan,
 * "Matrix Computations", 4th ed., §4.1.2, LDLᵀ by elimination), in a given elimination order.
 *
 * The RC networks of buildings are many short chains (wall layers) hanging between a few hubs
 * (room air nodes). Eliminating the chain nodes first and the hubs last keeps the fill-in to the
 * small block between the hubs, so one factorisation and each solve are nearly linear in size.
 */
export interface SymmetricMatrix {
  readonly n: number;
  readonly diagonal: Float64Array;
  /** Off-diagonal entries per row (symmetric: both (i, j) and (j, i) present). */
  readonly offDiagonal: readonly Map<number, number>[];
}

export interface LdlFactor {
  readonly order: Int32Array;
  readonly d: Float64Array;
  /** For each elimination step k: the rows below it and their multipliers l_ik. */
  readonly columns: readonly { readonly rows: Int32Array; readonly l: Float64Array }[];
}

/** Empty matrix with room for `n` rows. */
export function symmetricMatrix(n: number): SymmetricMatrix {
  return {
    n,
    diagonal: new Float64Array(n),
    offDiagonal: Array.from({ length: n }, () => new Map<number, number>()),
  };
}

/** Adds v to (i, j) and (j, i). */
export function addSymmetric(m: SymmetricMatrix, i: number, j: number, v: number): void {
  const ri = m.offDiagonal[i];
  const rj = m.offDiagonal[j];
  if (!ri || !rj) throw new RangeError(`index out of range: ${i}, ${j}`);
  ri.set(j, (ri.get(j) ?? 0) + v);
  rj.set(i, (rj.get(i) ?? 0) + v);
}

/** Factorises `m` (consumed: its entries are overwritten) in the given elimination order. */
export function factorise(m: SymmetricMatrix, order: Int32Array): LdlFactor {
  const eliminated = new Uint8Array(m.n);
  const d = new Float64Array(m.n);
  const columns: { rows: Int32Array; l: Float64Array }[] = [];
  for (const k of order) {
    const dk = m.diagonal[k] ?? 0;
    if (!(dk > 0)) throw new Error(`matrix not positive definite at node ${k}`);
    d[k] = dk;
    const row = m.offDiagonal[k] ?? new Map<number, number>();
    const rows: number[] = [];
    const a: number[] = [];
    for (const [i, v] of row) {
      if (eliminated[i]) continue;
      rows.push(i);
      a.push(v);
    }
    const l = a.map((v) => v / dk);
    // Schur complement update: a_ij -= l_i · a_kj for the remaining neighbours.
    for (let p = 0; p < rows.length; p++) {
      const i = rows[p] ?? 0;
      const li = l[p] ?? 0;
      m.diagonal[i] = (m.diagonal[i] ?? 0) - li * (a[p] ?? 0);
      const ri = m.offDiagonal[i];
      if (!ri) continue;
      for (let q = 0; q < rows.length; q++) {
        const j = rows[q] ?? 0;
        if (j !== i) ri.set(j, (ri.get(j) ?? 0) - li * (a[q] ?? 0));
      }
    }
    eliminated[k] = 1;
    columns.push({ rows: Int32Array.from(rows), l: Float64Array.from(l) });
  }
  return { order, d, columns };
}

/** Solves L·D·Lᵀ·x = b in place (b becomes x). */
export function solveInPlace(f: LdlFactor, b: Float64Array): void {
  const { order, d, columns } = f;
  for (let s = 0; s < order.length; s++) {
    const k = order[s] ?? 0;
    const col = columns[s];
    if (!col) continue;
    const yk = b[k] ?? 0;
    for (let p = 0; p < col.rows.length; p++) {
      const i = col.rows[p] ?? 0;
      b[i] = (b[i] ?? 0) - (col.l[p] ?? 0) * yk;
    }
  }
  for (let s = 0; s < order.length; s++) {
    const k = order[s] ?? 0;
    b[k] = (b[k] ?? 0) / (d[k] ?? 1);
  }
  for (let s = order.length - 1; s >= 0; s--) {
    const k = order[s] ?? 0;
    const col = columns[s];
    if (!col) continue;
    let x = b[k] ?? 0;
    for (let p = 0; p < col.rows.length; p++) x -= (col.l[p] ?? 0) * (b[col.rows[p] ?? 0] ?? 0);
    b[k] = x;
  }
}

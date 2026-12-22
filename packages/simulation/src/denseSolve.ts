/** Solves the small dense system A·x = b by Gaussian elimination with partial pivoting. */
export function solveDense(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i] ?? 0]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]?.[c] ?? 0) > Math.abs(m[p]?.[c] ?? 0)) p = r;
    const pivotRow = m[p];
    const current = m[c];
    if (!pivotRow || !current) continue;
    m[p] = current;
    m[c] = pivotRow;
    const pivot = pivotRow[c] ?? 0;
    if (pivot === 0) throw new Error('singular control system');
    for (let r = c + 1; r < n; r++) {
      const row = m[r];
      if (!row) continue;
      const f = (row[c] ?? 0) / pivot;
      for (let k = c; k <= n; k++) row[k] = (row[k] ?? 0) - f * (pivotRow[k] ?? 0);
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    const row = m[r] ?? [];
    let s = row[n] ?? 0;
    for (let k = r + 1; k < n; k++) s -= (row[k] ?? 0) * (x[k] ?? 0);
    x[r] = s / (row[r] ?? 1);
  }
  return x;
}

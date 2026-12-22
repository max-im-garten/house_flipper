import { describe, expect, it } from 'vitest';
import { addSymmetric, factorise, solveInPlace, symmetricMatrix } from './sparseLdl';

describe('sparse LDLᵀ', () => {
  it('solves a small SPD system in any elimination order', () => {
    // A = [[4,1,0],[1,3,1],[0,1,2]], x = [1,2,3] → b = [6,10,8]
    for (const order of [
      [0, 1, 2],
      [2, 0, 1],
      [1, 2, 0],
    ]) {
      const m = symmetricMatrix(3);
      m.diagonal.set([4, 3, 2]);
      addSymmetric(m, 0, 1, 1);
      addSymmetric(m, 1, 2, 1);
      const f = factorise(m, Int32Array.from(order));
      const b = Float64Array.from([6, 10, 8]);
      solveInPlace(f, b);
      expect([...b].map((v) => Number(v.toFixed(12)))).toEqual([1, 2, 3]);
    }
  });

  it('rejects a matrix that is not positive definite', () => {
    const m = symmetricMatrix(2);
    m.diagonal.set([1, 1]);
    addSymmetric(m, 0, 1, 2);
    expect(() => factorise(m, Int32Array.from([0, 1]))).toThrow(/positive definite/);
  });
});

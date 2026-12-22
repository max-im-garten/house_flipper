import { describe, expect, it } from 'vitest';
import { addChain } from './chain';
import { NetworkBuilder } from './network';

describe('element chain', () => {
  it('keeps the total resistance: series sum of 1/G equals Rsi + ΣR + Rse over A', () => {
    const b = new NetworkBuilder();
    const air = b.addNode(1000, true);
    const cells = [
      { thickness_m: 0.05, R_m2K_W: 0.1, C_J_m2K: 50_000 },
      { thickness_m: 0.05, R_m2K_W: 0.2, C_J_m2K: 0 },
      { thickness_m: 0.05, R_m2K_W: 0.3, C_J_m2K: 20_000 },
    ];
    const nodes = addChain(b, cells, 10, { node: air }, { boundary: 0 }, 0.13, 0.04);
    const net = b.build();
    expect(nodes).toHaveLength(2);
    const R = [...net.links, ...net.boundaryLinks].reduce((s, l) => s + 1 / l.G_W_K, 0);
    // (0.13 + 0.1 + 0.2 + 0.3 + 0.04) / 10 m² = 0.077 K/W
    expect(R).toBeCloseTo(0.077, 12);
    expect(net.capacity_J_K.slice(1)).toEqual([500_000, 200_000]);
  });

  it('turns a massless element into one conductance', () => {
    const b = new NetworkBuilder();
    const air = b.addNode(1000, true);
    addChain(b, [], 2, { node: air }, { boundary: 0 }, 0.13, 0.04);
    expect(b.build().boundaryLinks[0]?.G_W_K).toBeCloseTo(2 / 0.17, 12);
  });
});

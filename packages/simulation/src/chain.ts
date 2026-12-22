import type { NetworkBuilder } from './network';
import type { Cell } from './layerCells';

/** One end of an element: a network node (room air) or a boundary temperature. */
export type ChainEnd = { readonly node: number } | { readonly boundary: number };

function connect(b: NetworkBuilder, from: ChainEnd, to: number, G_W_K: number): void {
  if ('node' in from) b.link(from.node, to, G_W_K);
  else b.linkBoundary(to, from.boundary, G_W_K);
}

/**
 * Adds an element of area A as a chain of capacitive nodes (one per cell centre) between two
 * ends, with surface resistances on both sides. Massless cells (foils, air layers) only add
 * resistance. Returns the node indices inside → outside (empty for a massless element, which
 * becomes a single conductance; two boundaries cannot be linked and are ignored).
 */
export function addChain(
  b: NetworkBuilder,
  cells: readonly Cell[],
  area_m2: number,
  inside: ChainEnd,
  outside: ChainEnd,
  Rsi_m2K_W: number,
  Rse_m2K_W: number,
): number[] {
  const nodes: number[] = [];
  let previous: ChainEnd = inside;
  let pending = Rsi_m2K_W;
  for (const c of cells) {
    if (c.C_J_m2K <= 0) {
      pending += c.R_m2K_W;
      continue;
    }
    const node = b.addNode(c.C_J_m2K * area_m2);
    connect(b, previous, node, area_m2 / (pending + c.R_m2K_W / 2));
    nodes.push(node);
    previous = { node };
    pending = c.R_m2K_W / 2;
  }
  pending += Rse_m2K_W;
  const G = area_m2 / pending;
  if ('node' in previous) connect(b, outside, previous.node, G);
  else if ('node' in outside) connect(b, previous, outside.node, G);
  return nodes;
}

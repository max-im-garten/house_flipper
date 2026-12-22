/**
 * A thermal RC network: nodes with heat capacity, conductances between nodes, and conductances
 * from nodes to boundary temperatures (outdoor air, ground, unheated spaces) that the scenario
 * prescribes over time.
 */
export interface RcNetwork {
  /** Heat capacity per node [J/K]; 0 is allowed for nodes tied to others by conductances. */
  readonly capacity_J_K: readonly number[];
  readonly links: readonly Link[];
  readonly boundaryLinks: readonly BoundaryLink[];
  /** Nodes eliminated last by the solver (room air nodes: few, highly connected). */
  readonly hubs: ReadonlySet<number>;
}

export interface Link {
  readonly a: number;
  readonly b: number;
  readonly G_W_K: number;
}

export interface BoundaryLink {
  readonly node: number;
  /** Index into the boundary temperature vector of the scenario. */
  readonly boundary: number;
  readonly G_W_K: number;
}

/** Collects nodes and links; `build()` returns the immutable network. */
export class NetworkBuilder {
  private readonly capacity: number[] = [];
  private readonly links: Link[] = [];
  private readonly boundaryLinks: BoundaryLink[] = [];
  private readonly hubs = new Set<number>();

  addNode(capacity_J_K: number, hub = false): number {
    const index = this.capacity.length;
    this.capacity.push(capacity_J_K);
    if (hub) this.hubs.add(index);
    return index;
  }

  link(a: number, b: number, G_W_K: number): void {
    if (G_W_K > 0 && a !== b) this.links.push({ a, b, G_W_K });
  }

  linkBoundary(node: number, boundary: number, G_W_K: number): void {
    if (G_W_K > 0) this.boundaryLinks.push({ node, boundary, G_W_K });
  }

  get size(): number {
    return this.capacity.length;
  }

  build(): RcNetwork {
    return {
      capacity_J_K: [...this.capacity],
      links: [...this.links],
      boundaryLinks: [...this.boundaryLinks],
      hubs: new Set(this.hubs),
    };
  }
}

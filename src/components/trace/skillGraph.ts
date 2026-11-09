/**
 * Layout and state for the skill tree. Pure, so it is unit-tested and the
 * component only draws what this returns.
 *
 * Branches are vertical lanes and tiers are rows, so the tree reads top to
 * bottom in the order a student works through it and fits the page width.
 * When a lane holds two nodes in the same tier they sit side by side, and the
 * lane widens to fit.
 */

export interface GraphNodeInput {
  id: string;
  branchId: string;
  tier: number;
  deps: string[];
}

export type NodeState = 'done' | 'open' | 'locked';

export interface Placed {
  id: string;
  x: number;
  y: number;
}

export interface Lane {
  branchId: string;
  left: number;
  width: number;
}

export interface Edge {
  from: string;
  to: string;
  /** done: the target is proven; ready: leads into a node that is open now. */
  kind: 'done' | 'ready' | 'locked';
  d: string;
}

export interface GraphLayout {
  width: number;
  height: number;
  lanes: Lane[];
  nodes: Map<string, Placed>;
  edges: Edge[];
  tiers: number[];
}

export const GEOMETRY = {
  header: 64,
  rowH: 96,
  nodeW: 146,
  nodeH: 60,
  slotW: 156,
  lanePad: 12,
  laneGap: 12,
  bottomPad: 16,
} as const;

export function stateOf(node: GraphNodeInput, completed: ReadonlySet<string>): NodeState {
  if (completed.has(node.id)) return 'done';
  return node.deps.every((d) => completed.has(d)) ? 'open' : 'locked';
}

export function layoutGraph(
  nodes: readonly GraphNodeInput[],
  branchOrder: readonly string[],
  completed: ReadonlySet<string>
): GraphLayout {
  const g = GEOMETRY;
  // Rows come from dependency depth, not the authored `tier`, so a node always
  // sits below everything it needs even when the data's tiers disagree.
  const depth = depthOf(nodes);
  const tiers = [...new Set(depth.values())].sort((a, b) => a - b);
  const row = new Map(tiers.map((t, i) => [t, i]));

  const lanes: Lane[] = [];
  const placed = new Map<string, Placed>();
  let left = 0;

  for (const branchId of branchOrder) {
    const inLane = nodes.filter((n) => n.branchId === branchId);
    if (inLane.length === 0) continue;

    const perTier = new Map<number, GraphNodeInput[]>();
    for (const n of inLane) {
      const d = depth.get(n.id) ?? 0;
      perTier.set(d, [...(perTier.get(d) ?? []), n]);
    }
    const slots = Math.max(...[...perTier.values()].map((v) => v.length));
    const width = g.lanePad * 2 + slots * g.slotW - (g.slotW - g.nodeW);

    for (const [tier, group] of perTier) {
      // Centre a short row in the lane so single nodes sit on the lane's axis.
      const rowW = group.length * g.slotW - (g.slotW - g.nodeW);
      const offset = (width - rowW) / 2;
      group.forEach((n, i) => {
        placed.set(n.id, {
          id: n.id,
          x: left + offset + i * g.slotW,
          y: g.header + (row.get(tier) ?? 0) * g.rowH,
        });
      });
    }

    lanes.push({ branchId, left, width });
    left += width + g.laneGap;
  }

  const edges: Edge[] = [];
  for (const n of nodes) {
    const to = placed.get(n.id);
    if (!to) continue;
    const toState = stateOf(n, completed);
    for (const dep of n.deps) {
      const from = placed.get(dep);
      if (!from) continue;
      const x1 = from.x + g.nodeW / 2;
      const y1 = from.y + g.nodeH;
      const x2 = to.x + g.nodeW / 2;
      const y2 = to.y;
      const bend = Math.max(24, (y2 - y1) * 0.5);
      edges.push({
        from: dep,
        to: n.id,
        kind: toState === 'done' ? 'done' : toState === 'open' ? 'ready' : 'locked',
        d: `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`,
      });
    }
  }

  return {
    width: Math.max(0, left - g.laneGap),
    height: g.header + tiers.length * g.rowH - (g.rowH - g.nodeH) + g.bottomPad,
    lanes,
    nodes: placed,
    edges,
    tiers,
  };
}

/**
 * Longest prerequisite chain above each node: roots are 0, and every node is
 * one deeper than its deepest prerequisite. Unknown ids and cycles are ignored.
 */
export function depthOf(nodes: readonly GraphNodeInput[]): Map<string, number> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const memo = new Map<string, number>();
  const visiting = new Set<string>();
  const visit = (id: string): number => {
    const known = memo.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const deps = (byId.get(id)?.deps ?? []).filter((d) => byId.has(d));
    const d = deps.length ? Math.max(...deps.map(visit)) + 1 : 0;
    visiting.delete(id);
    memo.set(id, d);
    return d;
  };
  for (const n of nodes) visit(n.id);
  return memo;
}

/** Every node `id` depends on, directly or through other nodes. */
export function ancestors(id: string, nodes: readonly GraphNodeInput[]): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Set<string>();
  const walk = (cur: string) => {
    for (const d of byId.get(cur)?.deps ?? []) {
      if (!out.has(d)) {
        out.add(d);
        walk(d);
      }
    }
  };
  walk(id);
  return out;
}

/** Every node that depends on `id`, directly or through other nodes. */
export function descendants(id: string, nodes: readonly GraphNodeInput[]): Set<string> {
  const out = new Set<string>();
  const walk = (cur: string) => {
    for (const n of nodes) {
      if (n.deps.includes(cur) && !out.has(n.id)) {
        out.add(n.id);
        walk(n.id);
      }
    }
  };
  walk(id);
  return out;
}

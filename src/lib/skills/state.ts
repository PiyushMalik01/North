/**
 * Where a learner stands on each node of a skill tree.
 *
 * Pure: no database, no clock. The server feeds it the tree and the learner's
 * recorded facts, and every screen shows what comes out, so a node cannot be
 * in two different states on two devices.
 *
 * The rules:
 *  - a node is DONE only when an assessment has been passed for it;
 *  - a node is CLEARED as a prerequisite when it is done, when every one of
 *    its lessons has been finished, or when it is PLACED (a placement check was
 *    passed). Assessments are optional for moving on;
 *  - a node is LOCKED until every prerequisite is cleared, unless it is placed:
 *    the learner proved it, so its own prerequisites no longer gate it. A placed
 *    node is still not done: only the full test pays XP;
 *  - an unlocked node is IN PROGRESS once it has been started or a lesson has
 *    been finished, and OPEN before that.
 */

export type NodeState = 'locked' | 'open' | 'in-progress' | 'done';

export interface GraphNode {
  id: string;
  prerequisiteIds: readonly string[];
  lessonIds: readonly string[];
}

export interface LearnerFacts {
  completedLessonIds: ReadonlySet<string>;
  startedNodeIds: ReadonlySet<string>;
  doneNodeIds: ReadonlySet<string>;
  /** Nodes whose placement check was passed. Optional so older callers still compile. */
  placedNodeIds?: ReadonlySet<string>;
}

export interface NodeStanding {
  state: NodeState;
  /** Whether this node counts as finished for the nodes that depend on it. */
  cleared: boolean;
  lessonsDone: number;
  lessonsTotal: number;
  /** Prerequisites still in the way. Empty unless the node is locked. */
  blockedBy: string[];
}

export const NO_FACTS: LearnerFacts = {
  completedLessonIds: new Set(),
  startedNodeIds: new Set(),
  doneNodeIds: new Set(),
  placedNodeIds: new Set(),
};

export function computeStandings(
  nodes: readonly GraphNode[],
  facts: LearnerFacts
): Map<string, NodeStanding> {
  const known = new Set(nodes.map((n) => n.id));

  const progress = new Map<string, { cleared: boolean; lessonsDone: number }>();
  for (const node of nodes) {
    const lessonsDone = node.lessonIds.filter((id) => facts.completedLessonIds.has(id)).length;
    const done = facts.doneNodeIds.has(node.id);
    // A node with no lessons cannot be cleared by reading: only by proving it.
    const read = node.lessonIds.length > 0 && lessonsDone === node.lessonIds.length;
    const placed = facts.placedNodeIds?.has(node.id) ?? false;
    progress.set(node.id, { cleared: done || read || placed, lessonsDone });
  }

  const standings = new Map<string, NodeStanding>();
  for (const node of nodes) {
    const { cleared, lessonsDone } = progress.get(node.id)!;
    // A prerequisite outside this set has been retired and no longer gates.
    const blockedBy = node.prerequisiteIds.filter(
      (id) => known.has(id) && !progress.get(id)!.cleared
    );

    let state: NodeState;
    if (facts.doneNodeIds.has(node.id)) state = 'done';
    else if (blockedBy.length > 0 && !facts.placedNodeIds?.has(node.id)) state = 'locked';
    else if (facts.startedNodeIds.has(node.id) || lessonsDone > 0) state = 'in-progress';
    else state = 'open';

    standings.set(node.id, {
      state,
      cleared,
      lessonsDone,
      lessonsTotal: node.lessonIds.length,
      blockedBy: state === 'locked' ? blockedBy : [],
    });
  }
  return standings;
}

/**
 * Depth of each node: 0 for a root, otherwise one more than its deepest
 * prerequisite. This is the row a node sits on when the tree is drawn.
 */
export function computeTiers(
  nodes: readonly Pick<GraphNode, 'id' | 'prerequisiteIds'>[]
): Map<string, number> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const tiers = new Map<string, number>();
  const visiting = new Set<string>();

  const tierOf = (id: string): number => {
    const cached = tiers.get(id);
    if (cached !== undefined) return cached;
    // A cycle should be impossible, but must not hang the request if one exists.
    if (visiting.has(id)) return 0;
    visiting.add(id);

    let tier = 0;
    for (const dep of byId.get(id)!.prerequisiteIds) {
      if (byId.has(dep)) tier = Math.max(tier, tierOf(dep) + 1);
    }
    visiting.delete(id);
    tiers.set(id, tier);
    return tier;
  };

  for (const node of nodes) tierOf(node.id);
  return tiers;
}

/** True when adding "node needs prerequisite" would close a loop. */
export function wouldCreateCycle(
  nodes: readonly Pick<GraphNode, 'id' | 'prerequisiteIds'>[],
  nodeId: string,
  prerequisiteId: string
): boolean {
  if (nodeId === prerequisiteId) return true;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const stack = [prerequisiteId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === nodeId) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    stack.push(...(byId.get(current)?.prerequisiteIds ?? []));
  }
  return false;
}

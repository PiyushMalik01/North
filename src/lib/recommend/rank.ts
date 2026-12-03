/**
 * Which skill a learner should do next. Pure: no database, no clock, so the
 * same input always gives the same order.
 *
 * Order of rules:
 *  1. only nodes that are open or in progress are candidates;
 *  2. nodes on the learner's saved track, in track order;
 *  3. in-progress before open;
 *  4. a score from interest match, unlock value and level fit;
 *  5. shorter estimated hours, then id, to break ties.
 */
import { INTEREST_MAP } from './interests';
import type { SkillBranchDTO, SkillDifficulty, SkillNodeSummary } from '@/lib/skills/types';

export interface Recommendation {
  nodeId: string;
  slug: string;
  name: string;
  reason: string;
  estimatedHours: number;
  state: 'open' | 'in-progress';
}

export interface RankInput {
  nodes: readonly SkillNodeSummary[];
  branches: readonly SkillBranchDTO[];
  /** `UserProfile.interests`. */
  interests: readonly string[];
  /** `UserProfile.track`: node ids in the learner's order. */
  track: readonly string[];
  /** `UserSkillProgress.claimedLevel`, by node id. */
  claimed: Readonly<Record<string, SkillDifficulty>>;
  limit?: number;
}

const LEVEL: Record<SkillDifficulty, number> = { beginner: 0, intermediate: 1, advanced: 2 };

// Interest is a nudge, unlock value is capped so one hub cannot swamp the rest.
const W_INTEREST = 3;
const W_UNLOCK = 1;
const UNLOCK_CAP = 6;
const NO_TRACK = 1000;
const W_CLAIMED = 4;
const W_STRETCH = 1.5;

/** How many nodes list this one as a prerequisite, directly or further down. */
function unlockCounts(nodes: readonly SkillNodeSummary[]): Map<string, number> {
  const dependents = new Map<string, string[]>();
  for (const n of nodes) {
    for (const p of n.prerequisiteIds) dependents.set(p, [...(dependents.get(p) ?? []), n.id]);
  }
  const counts = new Map<string, number>();
  for (const n of nodes) {
    const seen = new Set<string>();
    const stack = [...(dependents.get(n.id) ?? [])];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(dependents.get(id) ?? []));
    }
    counts.set(n.id, seen.size);
  }
  return counts;
}

/** True when `word` begins a word of `text`: "next" is in "next.js", not in "context". */
function startsAWord(text: string, word: string): boolean {
  for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) {
    if (at === 0 || !/[a-z0-9]/.test(text[at - 1])) return true;
  }
  return false;
}

/** The label of the first interest that points at this node, if any. */
function interestMatch(
  node: SkillNodeSummary,
  branchSlug: string | undefined,
  interests: readonly string[]
): string | null {
  const text = `${node.name} ${node.slug} ${node.description}`.toLowerCase();
  for (const interest of interests) {
    const rule = INTEREST_MAP[interest];
    if (!rule) continue;
    if ((branchSlug && rule.branches.includes(branchSlug)) || rule.words.some((w) => startsAWord(text, w))) {
      return rule.label;
    }
  }
  return null;
}

export function rankRecommendations(input: RankInput): Recommendation[] {
  const { nodes, branches, interests, track, claimed, limit = 5 } = input;
  const unlocks = unlockCounts(nodes);
  const slugOf = new Map(branches.map((b) => [b.id, b.slug]));
  // How far along the learner is: more proven skills, harder nodes are fair.
  const reached = Math.min(2, Math.floor(nodes.filter((n) => n.state === 'done').length / 5));
  const trackAt = new Map(track.map((id, i) => [id, i]));

  const scored = nodes
    .filter((n): n is SkillNodeSummary & { state: 'open' | 'in-progress' } =>
      n.state === 'open' || n.state === 'in-progress'
    )
    .map((node) => {
      const label = interestMatch(node, node.branchId ? slugOf.get(node.branchId) : undefined, interests);
      const unlock = unlocks.get(node.id) ?? 0;
      const known = claimed[node.id];
      const score =
        (label ? W_INTEREST : 0) +
        Math.min(unlock, UNLOCK_CAP) * W_UNLOCK -
        (known ? LEVEL[known] * W_CLAIMED : 0) -
        Math.max(0, LEVEL[node.difficulty] - reached) * W_STRETCH;
      return { node, label, unlock, score, at: trackAt.get(node.id) };
    });

  scored.sort(
    (a, b) =>
      (a.at ?? NO_TRACK) - (b.at ?? NO_TRACK) ||
      Number(b.node.state === 'in-progress') - Number(a.node.state === 'in-progress') ||
      b.score - a.score ||
      a.node.estimatedHours - b.node.estimatedHours ||
      a.node.id.localeCompare(b.node.id)
  );

  return scored.slice(0, limit).map(({ node, label, unlock, at }) => ({
    nodeId: node.id,
    slug: node.slug,
    name: node.name,
    estimatedHours: node.estimatedHours,
    state: node.state,
    reason:
      at !== undefined
        ? 'On your track'
        : node.state === 'in-progress'
          ? 'You started this'
          : label
            ? `Matches your interest in ${label}`
            : unlock > 0
              ? `Leads to ${unlock} more skill${unlock === 1 ? '' : 's'}`
              : 'Ready for you now',
  }));
}

import type { SkillTreeDTO, SkillNodeSummary } from '@/lib/skills/types';
import type { SubjectSummary } from '@/lib/subjects/service';

/** Same as MAX_FOLLOWED in service.ts, which cannot be imported here (it pulls Prisma into the bundle). */
export const FOLLOW_CAP = 12;

/** The slug list after a follow or unfollow. A follow is added at the end; repeats change nothing. */
export function nextSlugs(current: string[], slug: string, follow: boolean): string[] {
  const rest = current.filter((s) => s !== slug);
  return follow ? [...rest, slug] : rest;
}

export function atCap(followedCount: number): boolean {
  return followedCount >= FOLLOW_CAP;
}

/** Split by the learner's intended set (which can be ahead of the server's `followed` flag). */
export function splitSubjects(subjects: SubjectSummary[], followed: string[]) {
  const set = new Set(followed);
  return {
    mine: subjects.filter((s) => set.has(s.slug)),
    others: subjects.filter((s) => !set.has(s.slug)),
  };
}

export interface TopicUnit {
  id: string;
  name: string;
  nodes: SkillNodeSummary[];
}

/** Topics by unit, in tree order within a unit. Empty units are dropped; topics with no known unit go last. */
export function groupTopics(tree: Pick<SkillTreeDTO, 'branches' | 'nodes'>): TopicUnit[] {
  const known = new Set(tree.branches.map((b) => b.id));
  const byTier = (a: SkillNodeSummary, b: SkillNodeSummary) => a.tier - b.tier;
  return [
    ...tree.branches.map((b) => ({ id: b.id, name: b.name, nodes: tree.nodes.filter((n) => n.branchId === b.id) })),
    { id: 'none', name: 'Other topics', nodes: tree.nodes.filter((n) => !n.branchId || !known.has(n.branchId)) },
  ]
    .filter((u) => u.nodes.length > 0)
    .map((u) => ({ ...u, nodes: [...u.nodes].sort(byTier) }));
}

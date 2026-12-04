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

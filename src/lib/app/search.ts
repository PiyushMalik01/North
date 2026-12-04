/**
 * The app's quick-jump index.
 *
 * The header search used to match zone names only, which meant typing a real
 * thing you were looking for ("hooks", "vercel", "two pointers") returned
 * nothing. This indexes what a learner actually searches for - courses,
 * roadmaps, skill nodes, assessments and roles - alongside the zones,
 * and tags each hit with the place it lives so the result is self-explaining.
 */
import { NAV_ITEMS } from '@/components/app/nav';
import type { SkillNodeSummary } from '@/lib/skills/types';
import type { CareersPayload } from '@/lib/careers/types';
import type { Course, Roadmap } from '@/data/platform/content';
import type { PastelKey } from '@/components/app/ui/palette';

export type SearchScope = 'all' | 'learn' | 'prove' | 'people' | 'jobs' | 'places';

interface SearchHit {
  id: string;
  /** What the user reads first. */
  title: string;
  /** Where it lives / what it is - always shown under the title. */
  context: string;
  href: string;
  scope: Exclude<SearchScope, 'all'>;
  hue: PastelKey;
  /** Extra words that should match but are not displayed. */
  keywords?: string;
}

export const SCOPES: { value: SearchScope; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'learn', label: 'Courses' },
  { value: 'prove', label: 'Assessments' },
  { value: 'jobs', label: 'Jobs' },
  { value: 'places', label: 'Places' },
];

/** Build the index. Content comes from the store so admin edits are searchable. */
export function buildIndex(
  courses: Course[],
  roadmaps: Roadmap[],
  nodes: SkillNodeSummary[] = [],
  careers: CareersPayload | null = null
): SearchHit[] {
  const hits: SearchHit[] = [];

  for (const z of NAV_ITEMS) {
    hits.push({
      id: `zone-${z.id}`,
      title: z.plain,
      context: `${z.label} - ${z.blurb}`,
      href: z.href,
      scope: 'places',
      hue: z.hue,
      keywords: `${z.label} ${z.hint}`,
    });
  }

  for (const c of courses) {
    hits.push({
      id: `course-${c.id}`,
      title: c.title,
      context: `Course · ${c.level} · +${c.xp} xp`,
      href: `/trace/course/${c.id}`,
      scope: 'learn',
      hue: 'blue',
      keywords: `${c.summary} ${(c.tags ?? []).join(' ')}`,
    });
  }

  for (const r of roadmaps) {
    hits.push({
      id: `roadmap-${r.id}`,
      title: r.title,
      context: `Roadmap · ${r.steps.length} courses`,
      href: '/trace',
      scope: 'learn',
      hue: 'blue',
      keywords: r.blurb,
    });
  }

  for (const n of nodes) {
    hits.push({
      id: `node-${n.id}`,
      title: n.name,
      context: `Skill on your path · +${n.xp} xp`,
      href: `/skills/${n.slug}`,
      scope: 'learn',
      hue: 'mint',
      keywords: n.description,
    });
  }

  for (const r of careers?.roles ?? []) {
    hits.push({
      id: `role-${r.slug}`,
      title: r.title,
      context: `Role · ${r.match}% of its skills proven`,
      href: '/field',
      scope: 'jobs',
      hue: 'peach',
      keywords: `${r.summary} ${r.skills.map((x) => x.name).join(' ')}`,
    });
  }

  for (const f of careers?.firms ?? []) {
    hits.push({
      id: `firm-${f.slug}`,
      title: f.name,
      context: `Company · ${f.sector}`,
      href: '/field/firms',
      scope: 'jobs',
      hue: 'peach',
      keywords: `${f.blurb} ${f.stack.join(' ')} ${f.roles.map((x) => x.title).join(' ')}`,
    });
  }

  return hits;
}

/** Rank: title prefix beats title substring beats a keyword match. */
export function search(
  index: SearchHit[],
  raw: string,
  scope: SearchScope,
  limit = 7
): SearchHit[] {
  const q = raw.trim().toLowerCase();
  if (!q) return [];

  const scored: { hit: SearchHit; score: number }[] = [];
  for (const hit of index) {
    if (scope !== 'all' && hit.scope !== scope) continue;
    const title = hit.title.toLowerCase();
    let score = 0;
    if (title.startsWith(q)) score = 3;
    else if (title.includes(q)) score = 2;
    else if (`${hit.context} ${hit.keywords ?? ''}`.toLowerCase().includes(q)) score = 1;
    if (score > 0) scored.push({ hit, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.hit.title.length - b.hit.title.length)
    .slice(0, limit)
    .map((s) => s.hit);
}

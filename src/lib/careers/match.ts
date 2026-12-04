/**
 * Skill-to-job mapping, pure. A role's match is the weighted share of its
 * skills the learner has proven (passed the test); a skill's demand is how
 * much the curated roles ask for it, weighted by how central it is to each.
 */
import type { RoleSkillView, SkillDemandView, SkillStateName } from './types';

export const MAX_WEIGHT = 3;

export function roleMatch(skills: readonly Pick<RoleSkillView, 'weight' | 'state'>[]): number {
  const total = skills.reduce((a, s) => a + s.weight, 0);
  if (total === 0) return 0;
  const have = skills.filter((s) => s.state === 'done').reduce((a, s) => a + s.weight, 0);
  return Math.floor((have / total) * 100);
}

interface DemandRole {
  slug: string;
  title: string;
  demand: number;
  skills: readonly {
    nodeId: string;
    slug: string;
    name: string;
    weight: number;
    state: SkillStateName;
  }[];
}

export function skillDemand(roles: readonly DemandRole[]): SkillDemandView[] {
  const bySkill = new Map<string, SkillDemandView & { raw: number }>();
  for (const role of roles) {
    for (const s of role.skills) {
      const row = bySkill.get(s.nodeId) ?? {
        nodeId: s.nodeId,
        slug: s.slug,
        name: s.name,
        demand: 0,
        coreIn: 0,
        roles: [],
        state: s.state,
        raw: 0,
      };
      row.raw += (role.demand * s.weight) / MAX_WEIGHT;
      if (s.weight === MAX_WEIGHT) row.coreIn += 1;
      row.roles.push({ slug: role.slug, title: role.title, weight: s.weight });
      bySkill.set(s.nodeId, row);
    }
  }
  const top = Math.max(0, ...[...bySkill.values()].map((r) => r.raw));
  return [...bySkill.values()]
    .map(({ raw, ...row }) => ({
      ...row,
      demand: top > 0 ? Math.round((raw / top) * 100) : 0,
      roles: row.roles.sort((a, b) => b.weight - a.weight || a.title.localeCompare(b.title)),
    }))
    .sort((a, b) => b.demand - a.demand || a.name.localeCompare(b.name));
}

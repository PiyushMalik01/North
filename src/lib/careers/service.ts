/** The careers dataset for one learner: roles with their match, skill demand and firms. */
import { prisma } from '@/lib/prisma';
import { readTrees } from '@/lib/skills/service';
import { roleMatch, skillDemand } from './match';
import type { CareersPayload, RoleView, SkillStateName } from './types';

const dateOnly = (d: Date) => d.toISOString().slice(0, 10);

export async function readCareers(userId: string): Promise<CareersPayload> {
  const [trees, roles, firms] = await Promise.all([
    readTrees(userId),
    prisma.marketRole.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: {
        skills: {
          include: { node: { select: { id: true, slug: true, name: true, retiredAt: true } } },
        },
        firms: {
          where: { firm: { published: true } },
          include: { firm: { select: { slug: true, name: true } } },
        },
      },
    }),
    prisma.firm.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { roles: { where: { role: { published: true } }, select: { roleId: true } } },
    }),
  ]);

  const state = new Map<string, SkillStateName>(
    trees.flatMap((t) => t.nodes.map((n) => [n.id, n.state]))
  );

  const roleViews: RoleView[] = roles.map((r) => {
    const skills = r.skills
      .filter((s) => s.node.retiredAt === null)
      .map((s) => ({
        nodeId: s.node.id,
        slug: s.node.slug,
        name: s.node.name,
        weight: s.weight,
        state: state.get(s.node.id) ?? 'locked',
      }))
      .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      summary: r.summary,
      demand: r.demand,
      trend: r.trend,
      salaryMinLpa: r.salaryMinLpa,
      salaryMaxLpa: r.salaryMaxLpa,
      source: r.source,
      sourceUrl: r.sourceUrl,
      asOf: dateOnly(r.asOf),
      skills,
      match: roleMatch(skills),
      firms: r.firms.map((f) => f.firm),
    };
  });

  const byId = new Map(roleViews.map((r) => [r.id, r]));
  const asOf = roles.reduce<Date | null>((a, r) => (a && a > r.asOf ? a : r.asOf), null);

  return {
    roles: roleViews,
    skills: skillDemand(roleViews),
    firms: firms.map((f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      blurb: f.blurb,
      sector: f.sector,
      url: f.url,
      stack: f.stack,
      roles: f.roles.flatMap(({ roleId }) => {
        const r = byId.get(roleId);
        return r ? [{ slug: r.slug, title: r.title, match: r.match }] : [];
      }),
    })),
    asOf: asOf ? dateOnly(asOf) : null,
  };
}

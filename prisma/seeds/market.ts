import type { PrismaClient } from '@prisma/client';
import { MARKET_AS_OF, MARKET_SOURCE, firms, roles } from './data/market';
import { log } from './context';

/**
 * Create the starter careers dataset. Create-only: a role or firm that
 * already exists is left exactly as an admin last saved it.
 */
export async function seedMarket(prisma: PrismaClient): Promise<void> {
  const nodes = await prisma.skillNode.findMany({ select: { id: true, slug: true } });
  const nodeId = new Map(nodes.map((n) => [n.slug, n.id]));
  let createdRoles = 0;
  let createdFirms = 0;

  for (const [i, r] of roles.entries()) {
    if (await prisma.marketRole.findUnique({ where: { slug: r.slug }, select: { id: true } }))
      continue;
    await prisma.marketRole.create({
      data: {
        slug: r.slug,
        title: r.title,
        summary: r.summary,
        demand: r.demand,
        trend: r.trend,
        salaryMinLpa: r.salary[0],
        salaryMaxLpa: r.salary[1],
        source: MARKET_SOURCE,
        asOf: new Date(`${MARKET_AS_OF}T00:00:00.000Z`),
        sortOrder: i,
        skills: {
          create: Object.entries(r.skills).flatMap(([slug, weight]) => {
            const id = nodeId.get(slug);
            return id ? [{ nodeId: id, weight }] : [];
          }),
        },
      },
    });
    createdRoles += 1;
  }

  const roleIds = new Map(
    (await prisma.marketRole.findMany({ select: { id: true, slug: true } })).map((r) => [
      r.slug,
      r.id,
    ])
  );
  for (const [i, f] of firms.entries()) {
    if (await prisma.firm.findUnique({ where: { slug: f.slug }, select: { id: true } })) continue;
    await prisma.firm.create({
      data: {
        slug: f.slug,
        name: f.name,
        blurb: f.blurb,
        sector: f.sector,
        url: f.url,
        sortOrder: i,
        roles: {
          create: f.roles.flatMap((slug) => {
            const id = roleIds.get(slug);
            return id ? [{ roleId: id }] : [];
          }),
        },
      },
    });
    createdFirms += 1;
  }
  log(`✓ careers: ${createdRoles} new roles, ${createdFirms} new firms`);
}

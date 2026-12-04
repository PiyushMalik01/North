import { prisma } from '@/lib/prisma';
import { visibleTo } from '@/lib/events/helpers';
import { loadViewer, visibleWhere } from '@/lib/challenges/access';
import { placementSummary } from '@/lib/colleges/placements';

/**
 * drift: what is moving around a learner, read from North's own data.
 *
 *  - event: upcoming events and open challenges the viewer may see;
 *  - peer:  how many students proved each skill this week (counts only, never names);
 *  - market: hiring demand from the market data, and the viewer's college placement season;
 *  - news:  new free courses, and the viewer's college announcements.
 *
 * Every source respects the same visibility rule its own screen uses.
 */
export type DriftKind = 'news' | 'market' | 'peer' | 'event';

export interface DriftItem {
  /** Stable across loads, so a saved item stays saved: `<source>:<row id>`. */
  id: string;
  kind: DriftKind;
  title: string;
  body: string;
  source: string;
  /** When it happened (ISO). Sorts the feed. */
  at: string;
  /** For an event, when it starts (ISO). */
  startsAt?: string;
  tags: string[];
  href: string;
}

const DAY = 86_400_000;
/** A skill's weekly count is shown only from this many passes, so no one student can be singled out. */
export const MIN_PEER_COUNT = 3;

const inr = (n: number) => n.toLocaleString('en-IN');

export async function driftFor(userId: string, now = new Date()): Promise<DriftItem[]> {
  const viewer = await loadViewer(userId);
  const member = await prisma.collegeMember.findUnique({
    where: { userId },
    select: { status: true, college: { select: { id: true, name: true } } },
  });
  const college = member?.status === 'ACTIVE' ? member.college : null;
  const weekAgo = new Date(now.getTime() - 7 * DAY);

  const [events, challenges, passes, roles, courses, broadcasts, placements] = await Promise.all([
    prisma.event.findMany({
      where: { AND: [visibleTo(userId), { startsAt: { gte: now } }] },
      orderBy: { startsAt: 'asc' },
      take: 8,
      select: {
        id: true,
        slug: true,
        kind: true,
        title: true,
        host: true,
        blurb: true,
        startsAt: true,
        createdAt: true,
      },
    }),
    prisma.challenge.findMany({
      where: { AND: [visibleWhere(viewer), { opensAt: { lte: now }, closesAt: { gt: now } }] },
      orderBy: { closesAt: 'asc' },
      take: 5,
      select: {
        id: true,
        slug: true,
        title: true,
        brief: true,
        sponsor: true,
        prize: true,
        opensAt: true,
        closesAt: true,
      },
    }),
    prisma.assessmentAttempt.groupBy({
      by: ['assessmentId'],
      where: { passed: true, submittedAt: { gte: weekAgo }, assessment: { type: 'SKILL' } },
      _count: { _all: true },
      _max: { submittedAt: true },
      orderBy: { _count: { assessmentId: 'desc' } },
      take: 12,
    }),
    prisma.marketRole.findMany({
      where: { published: true },
      orderBy: [{ trend: 'asc' }, { demand: 'desc' }],
      take: 4,
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        demand: true,
        trend: true,
        salaryMinLpa: true,
        salaryMaxLpa: true,
        source: true,
        asOf: true,
      },
    }),
    prisma.course.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 60 * DAY) } },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        title: true,
        summary: true,
        tags: true,
        createdAt: true,
        provider: { select: { name: true } },
      },
    }),
    college
      ? prisma.broadcast.findMany({
          where: { collegeId: college.id, kind: 'ANNOUNCEMENT' },
          orderBy: { createdAt: 'desc' },
          take: 3,
          select: { id: true, title: true, body: true, createdAt: true },
        })
      : [],
    college ? placementSummary(college.id) : null,
  ]);

  const items: DriftItem[] = [];

  for (const e of events) {
    items.push({
      id: `event:${e.id}`,
      kind: 'event',
      title: e.title,
      body: e.blurb,
      source: e.host,
      at: e.createdAt.toISOString(),
      startsAt: e.startsAt.toISOString(),
      tags: [e.kind.toLowerCase()],
      href: '/flare',
    });
  }
  for (const c of challenges) {
    items.push({
      id: `challenge:${c.id}`,
      kind: 'event',
      title: `Challenge: ${c.title}`,
      body: c.brief,
      source: c.sponsor ?? 'North',
      at: c.opensAt.toISOString(),
      tags: ['challenge', ...(c.prize ? ['prize'] : [])],
      href: `/flare/challenges/${encodeURIComponent(c.slug)}`,
    });
  }

  const shown = passes.filter((p) => p._count._all >= MIN_PEER_COUNT);
  if (shown.length > 0) {
    const tests = await prisma.assessment.findMany({
      where: { id: { in: shown.map((p) => p.assessmentId) } },
      select: {
        id: true,
        skill: { select: { slug: true, name: true, tree: { select: { name: true } } } },
      },
    });
    const byId = new Map(tests.map((t) => [t.id, t.skill]));
    for (const p of shown.slice(0, 5)) {
      const skill = byId.get(p.assessmentId);
      if (!skill) continue;
      items.push({
        id: `peer:${p.assessmentId}:${weekAgo.toISOString().slice(0, 10)}`,
        kind: 'peer',
        title: `${p._count._all} students proved ${skill.name} this week`,
        body: `They passed its skill test: a quiz, rapid fire and a written explanation. ${skill.tree.name} track.`,
        source: 'North',
        at: (p._max.submittedAt ?? now).toISOString(),
        tags: [skill.slug],
        href: `/skills/${encodeURIComponent(skill.slug)}`,
      });
    }
  }

  for (const r of roles) {
    const pay =
      r.salaryMinLpa && r.salaryMaxLpa ? ` Pay: ${r.salaryMinLpa} to ${r.salaryMaxLpa} LPA.` : '';
    const trend = r.trend === 'UP' ? 'rising' : r.trend === 'DOWN' ? 'cooling' : 'steady';
    items.push({
      id: `market:${r.id}`,
      kind: 'market',
      title: `${r.title}: demand ${trend}, ${inr(r.demand)} openings`,
      body: `${r.summary}${pay}`,
      source: r.source,
      at: r.asOf.toISOString(),
      tags: ['jobs', r.slug],
      href: '/field/market',
    });
  }
  if (college && placements) {
    const sum = (placements.summary ?? {}) as {
      totalOffersExtended?: number;
      medianPackageSecuredLPA?: number;
    };
    const top = placements.topCompanies[0];
    const offers = sum.totalOffersExtended;
    items.push({
      id: `placements:${college.id}:${placements.session}`,
      kind: 'market',
      title: offers
        ? `${college.name}: ${inr(offers)} offers from ${inr(placements.companies)} companies in ${placements.session}`
        : `${college.name}: ${inr(placements.companies)} companies hired in ${placements.session}`,
      body:
        (sum.medianPackageSecuredLPA ? `Median package ${sum.medianPackageSecuredLPA} LPA. ` : '') +
        (top ? `Most offers: ${top.company} (${top.offers}).` : ''),
      source: 'Placement cell',
      at: placements.sourceUpdatedAt ?? now.toISOString(),
      tags: ['placements'],
      href: '/huddle/college/analytics',
    });
  }

  for (const c of courses) {
    items.push({
      id: `course:${c.id}`,
      kind: 'news',
      title: `New free course: ${c.title}`,
      body: c.summary,
      source: c.provider?.name ?? 'North',
      at: c.createdAt.toISOString(),
      tags: c.tags.slice(0, 3),
      href: `/trace/course/${encodeURIComponent(c.id)}`,
    });
  }
  for (const b of broadcasts) {
    items.push({
      id: `broadcast:${b.id}`,
      kind: 'news',
      title: b.title,
      body: b.body.length > 280 ? `${b.body.slice(0, 277)}...` : b.body,
      source: college!.name,
      at: b.createdAt.toISOString(),
      tags: ['college'],
      href: '/huddle/college',
    });
  }

  return items.sort((a, b) => b.at.localeCompare(a.at));
}

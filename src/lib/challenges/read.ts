import type { Prisma } from '@prisma/client';
import { notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import { canEnter, canSee, canVote, isPoster, loadViewer, visibleWhere } from './access';
import { deriveState } from './state';

const PAGE = 30;
const collegeSelect = { select: { name: true, slug: true } } as const;

function stateWhere(state: 'open' | 'judging' | 'closed', now: Date): Prisma.ChallengeWhereInput {
  if (state === 'closed') return { judgedAt: { not: null } };
  if (state === 'judging') return { judgedAt: null, closesAt: { lte: now } };
  return { judgedAt: null, opensAt: { lte: now }, closesAt: { gt: now } };
}

export async function listChallenges(viewerId: string, q: { state?: 'open' | 'judging' | 'closed'; cursor?: string }) {
  const viewer = await loadViewer(viewerId);
  const now = new Date();
  const rows = await prisma.challenge.findMany({
    where: { AND: [visibleWhere(viewer), q.state ? stateWhere(q.state, now) : {}] },
    orderBy: [{ closesAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    select: {
      slug: true, id: true, collegeId: true, title: true, brief: true, sponsor: true, prize: true, college: collegeSelect,
      opensAt: true, closesAt: true, judgedAt: true, _count: { select: { submissions: true } },
      submissions: { where: { userId: viewerId }, select: { status: true } },
    },
  });
  const page = rows.slice(0, PAGE);
  return {
    items: page.map(({ _count, submissions, collegeId, ...c }) => ({
      ...c,
      state: deriveState(c, now),
      // Entry counts would show the field before judging: hidden from entrants while it is open.
      submissionCount: ['upcoming', 'open'].includes(deriveState(c, now)) && !isPoster(viewer, { collegeId }) ? null : _count.submissions,
      mySubmission: submissions[0]?.status ?? null,
    })),
    nextCursor: rows.length > PAGE ? page[page.length - 1].id : null,
  };
}

export async function getChallenge(viewerId: string, slug: string) {
  const viewer = await loadViewer(viewerId);
  const c = await prisma.challenge.findUnique({
    where: { slug },
    include: { college: collegeSelect },
  });
  if (!c || !canSee(viewer, c)) throw notFound('Challenge not found');
  const poster = isPoster(viewer, c);
  const judged = c.judgedAt !== null;
  const showVotes = poster || judged;
  const seeAll = poster || (c.judgedAt === null && new Date() >= c.closesAt && canVote(viewer, c));
  const subs = await prisma.challengeSubmission.findMany({
    where: seeAll ? { challengeId: c.id } : { challengeId: c.id, OR: [{ userId: viewerId }, ...(judged ? [{ status: 'ACCEPTED' as const }] : [])] },
    orderBy: [{ winner: 'desc' }, { createdAt: 'asc' }],
    select: {
      id: true, repoUrl: true, demoUrl: true, note: true, status: true, winner: true, reviewedAt: true, createdAt: true,
      user: { select: { id: true, name: true, image: true } },
      _count: { select: { votes: true } },
      votes: { where: { userId: viewerId }, select: { id: true } },
    },
  });
  return {
    slug: c.slug, title: c.title, brief: c.brief, sponsor: c.sponsor, prize: c.prize, college: c.college,
    opensAt: c.opensAt, closesAt: c.closesAt, judgedAt: c.judgedAt,
    state: deriveState(c),
    isPoster: poster,
    canEnter: canEnter(viewer, c),
    submissions: subs.map(({ _count, votes, user, ...s }) => ({
      ...s, author: user, votes: showVotes ? _count.votes : null, iVoted: votes.length > 0,
    })),
  };
}

/** Accepted work with the date it was accepted. Public by design: no links, no notes. */
export async function proofOfWork(userId: string, viewerId: string | null) {
  // The owner sees all; others see platform challenges and the college challenges they can see;
  // no viewer (the public profile) sees platform challenges only.
  const visible = userId === viewerId ? {} : viewerId === null ? { collegeId: null } : visibleWhere(await loadViewer(viewerId));
  const rows = await prisma.challengeSubmission.findMany({
    where: { userId, status: 'ACCEPTED', reviewedAt: { not: null }, challenge: { judgedAt: { not: null }, ...visible } },
    orderBy: { reviewedAt: 'desc' },
    select: { winner: true, reviewedAt: true, challenge: { select: { title: true, slug: true, college: collegeSelect } } },
  });
  return rows.map(({ challenge, ...r }) => ({ ...r, title: challenge.title, slug: challenge.slug, college: challenge.college }));
}

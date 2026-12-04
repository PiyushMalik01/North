import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { readableTrees } from '@/lib/skills/access';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { standingsFor } from '@/lib/skills/service';
import { settleIfExpired } from '@/lib/assessments/clock';
import { drawChallenge } from '@/lib/assessments/coding';
import { MOCK_DEFAULTS } from '@/lib/assessments/defaults';
import { mockId, mockPool } from '@/lib/assessments/mock';
import { GRACE_MS } from '@/lib/assessments/scoring';
import type { MockEntry, MockList } from '@/lib/assessments/types';

/** The mocks of one readable tree: the subject's mock exam, then one per node with enough practice questions. */
export async function listMocks(userId: string, treeSlug = PRIMARY_TREE_SLUG): Promise<MockList> {
  const tree = await prisma.skillTree.findFirst({
    where: { AND: [{ slug: treeSlug }, await readableTrees(userId)] },
    select: { id: true, slug: true, name: true, kind: true },
  });
  if (!tree) throw notFound('Tree not found');

  const [{ byTree }, counts] = await Promise.all([
    standingsFor(prisma, userId, [tree.id]),
    prisma.question.groupBy({
      by: ['skillId'],
      where: { ...mockPool, skill: { retiredAt: null, treeId: tree.id } },
      _count: { _all: true },
    }),
  ]);
  const nodes = byTree.get(tree.id) ?? [];
  const practice = new Map(counts.map((c) => [c.skillId, c._count._all]));
  const total = counts.reduce((sum, c) => sum + c._count._all, 0);
  const subject = tree.kind === 'SUBJECT';
  const offered = nodes.filter((n) => (practice.get(n.id) ?? 0) >= MOCK_DEFAULTS.minQuestions);
  const ids = [
    ...(subject ? [mockId('tree', tree.id)] : []),
    ...offered.map((n) => mockId('skill', n.id)),
  ];

  // The lazy close, so a mock whose clock ran out shows its score, not a resume.
  const now = Date.now();
  const expired = await prisma.assessmentAttempt.findMany({
    where: {
      userId,
      assessmentId: { in: ids },
      status: 'IN_PROGRESS',
      deadlineAt: { lt: new Date(now - GRACE_MS) },
    },
    select: { id: true },
  });
  for (const a of expired) await settleIfExpired(userId, a.id);

  const [rows, best, running] = await Promise.all([
    prisma.assessment.findMany({
      where: { id: { in: ids } },
      select: { id: true, timeLimit: true },
    }),
    prisma.assessmentAttempt.groupBy({
      by: ['assessmentId'],
      where: { userId, assessmentId: { in: ids }, status: 'GRADED' },
      _max: { scorePercent: true },
    }),
    prisma.assessmentAttempt.findMany({
      where: {
        userId,
        assessmentId: { in: ids },
        status: 'IN_PROGRESS',
        deadlineAt: { gt: new Date(now - GRACE_MS) },
      },
      select: { id: true, assessmentId: true },
    }),
  ]);
  const minutesOf = new Map(rows.map((r) => [r.id, r.timeLimit]));
  const bestOf = new Map(best.map((b) => [b.assessmentId, b._max.scorePercent]));
  const runningOf = new Map(running.map((r) => [r.assessmentId, r.id]));
  const entry = (
    id: string,
    rest: Omit<MockEntry, 'minutes' | 'best' | 'attemptId'>,
    minutes: number
  ): MockEntry => ({
    ...rest,
    minutes: minutesOf.get(id) ?? minutes,
    best: bestOf.get(id) ?? null,
    attemptId: runningOf.get(id) ?? null,
  });

  const mocks: MockEntry[] = [];
  if (subject) {
    const ready = total >= MOCK_DEFAULTS.minQuestions;
    mocks.push(
      entry(
        mockId('tree', tree.id),
        {
          scope: 'tree',
          skillId: null,
          slug: null,
          title: `Mock exam: ${tree.name}`,
          questionCount: Math.min(total, MOCK_DEFAULTS.tree.questions),
          coding: false,
          canStart: ready,
          reason: ready ? null : 'This subject needs more practice questions first.',
        },
        MOCK_DEFAULTS.tree.minutes
      )
    );
  }
  for (const n of offered) {
    const locked = n.state === 'locked';
    mocks.push(
      entry(
        mockId('skill', n.id),
        {
          scope: 'skill',
          skillId: n.id,
          slug: n.slug,
          title: `Mock OA: ${n.name}`,
          questionCount: Math.min(practice.get(n.id) ?? 0, MOCK_DEFAULTS.skill.questions),
          coding: drawChallenge({ slug: n.slug, treeSlug: tree.slug }) !== null,
          canStart: !locked,
          reason: locked ? 'Finish the skills this one depends on first.' : null,
        },
        MOCK_DEFAULTS.skill.minutes
      )
    );
  }
  return { tree: { slug: tree.slug, name: tree.name, kind: tree.kind }, mocks };
}

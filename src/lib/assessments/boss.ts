import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { readableTrees } from '@/lib/skills/access';
import { standingsFor } from '@/lib/skills/service';
import { closeExpired, settleIfExpired } from '@/lib/assessments/clock';
import { drawChallenge } from '@/lib/assessments/coding';
import { BOSSES, BOSS_DEFAULTS, bossSections } from '@/lib/assessments/defaults';
import { ensureSitting, mockPool, spread } from '@/lib/assessments/mock';
import { readAttempt } from '@/lib/assessments/read';
import { GRACE_MS, shuffle } from '@/lib/assessments/scoring';
import type { AttemptDTO, BossEntry } from '@/lib/assessments/types';

type Db = Prisma.TransactionClient | typeof prisma;

export const bossId = (branchId: string) => `boss:${branchId}`;

/** A boss branch the learner may read, with its live nodes and how many are proven. */
async function bossBranch(db: Db, userId: string, branchSlug: string) {
  const boss = BOSSES.find((b) => b.branchSlug === branchSlug);
  if (!boss) throw notFound('Boss not found');
  const branch = await db.skillBranch.findFirst({
    where: {
      slug: boss.branchSlug,
      tree: { AND: [{ slug: boss.treeSlug }, await readableTrees(userId, db)] },
    },
    select: { id: true, slug: true, name: true, treeId: true, tree: { select: { slug: true } } },
  });
  if (!branch) throw notFound('Boss not found');
  // The same standing that unlocks dependents: a node counts when it is cleared (done, read through, or placed).
  const { byTree } = await standingsFor(db, userId, [branch.treeId]);
  const nodes = (byTree.get(branch.treeId) ?? []).filter((n) => n.branchId === branch.id);
  const remaining = nodes.filter((n) => !n.cleared).length;
  return { branch, nodes, remaining };
}

/** One entry per boss the learner may read. */
export async function listBosses(userId: string): Promise<BossEntry[]> {
  const out: BossEntry[] = [];
  for (const boss of BOSSES) {
    const found = await bossBranch(prisma, userId, boss.branchSlug).catch(() => null);
    if (!found) continue;
    const { branch, remaining } = found;
    const where = { userId, assessmentId: bossId(branch.id) };
    const stale = await prisma.assessmentAttempt.findMany({
      where: { ...where, status: 'IN_PROGRESS', deadlineAt: { lt: new Date(Date.now() - GRACE_MS) } },
      select: { id: true },
    });
    for (const a of stale) await settleIfExpired(userId, a.id);

    const [running, last, best, defeated] = await Promise.all([
      prisma.assessmentAttempt.findFirst({
        where: { ...where, status: 'IN_PROGRESS' },
        orderBy: { startedAt: 'desc' },
        select: { id: true },
      }),
      prisma.assessmentAttempt.findFirst({
        where,
        orderBy: { startedAt: 'desc' },
        select: { startedAt: true },
      }),
      prisma.assessmentAttempt.aggregate({
        where: { ...where, status: 'GRADED' },
        _max: { scorePercent: true },
      }),
      prisma.assessmentAttempt.findFirst({
        where: { ...where, passed: true },
        orderBy: { gradedAt: 'asc' },
        select: { gradedAt: true },
      }),
    ]);
    const opens = last ? new Date(last.startedAt.getTime() + BOSS_DEFAULTS.cooldownMs) : null;
    const cooling = opens !== null && opens.getTime() > Date.now();
    out.push({
      branch: { slug: branch.slug, name: branch.name },
      tree: branch.tree.slug,
      state: running
        ? 'running'
        : remaining > 0
          ? 'locked'
          : cooling
            ? 'cooling'
            : defeated
              ? 'defeated'
              : 'ready',
      remaining,
      nextAt: !running && remaining === 0 && cooling ? opens.toISOString() : null,
      attemptId: running?.id ?? null,
      best: best._max.scorePercent,
      defeatedAt: defeated?.gradedAt?.toISOString() ?? null,
    });
  }
  return out;
}

/** Start the boss of a branch, or hand back the attempt still on the clock. */
export async function startBoss(userId: string, branchSlug: string): Promise<AttemptDTO> {
  const attemptId = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const { branch, nodes, remaining } = await bossBranch(tx, userId, branchSlug);
    if (remaining > 0) {
      throw conflict(`Prove ${remaining} more skill${remaining === 1 ? '' : 's'} in ${branch.name} first.`);
    }
    const id = bossId(branch.id);
    const running = await tx.assessmentAttempt.findFirst({
      where: { userId, assessmentId: id, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
    });
    if (running && !(await closeExpired(tx, running.id))) return running.id;

    const last = await tx.assessmentAttempt.findFirst({
      where: { userId, assessmentId: id },
      orderBy: { startedAt: 'desc' },
      select: { startedAt: true },
    });
    const opens = last ? last.startedAt.getTime() + BOSS_DEFAULTS.cooldownMs : 0;
    if (opens > Date.now()) {
      throw conflict(`The boss opens again at ${new Date(opens).toISOString()}.`);
    }

    const rows = await tx.question.findMany({
      where: { ...mockPool, skillId: { in: nodes.map((n) => n.id) } },
      select: { id: true, skillId: true },
    });
    const grouped = new Map<string, string[]>();
    for (const r of rows) grouped.set(r.skillId, [...(grouped.get(r.skillId) ?? []), r.id]);
    const { quiz, rapid, minQuestions } = BOSS_DEFAULTS;
    const dealt = spread([...grouped.values()], quiz + rapid);
    if (dealt.length < minQuestions) {
      throw conflict('This boss is not ready yet: it needs more practice questions.');
    }
    // A short bank keeps the 12 to 8 proportion; no question sits in both phases.
    const first = Math.min(quiz, Math.ceil((dealt.length * quiz) / (quiz + rapid)));
    const challenge = shuffle(nodes)
      .map((n) => drawChallenge({ slug: n.slug, treeSlug: branch.tree.slug }))
      .find((c) => c !== null);

    const assessment = await ensureSitting(
      tx,
      {
        id,
        type: 'BOSS',
        title: `Boss: ${branch.name}`,
        description: `Beat the ${branch.name} boss under one clock. It pays XP once, on the first defeat.`,
        difficulty: 'ADVANCED',
        minutes: BOSS_DEFAULTS.minutes,
      },
      { branchId: branch.id },
      bossSections()
    );
    const quizIds = dealt.slice(0, first);
    const rapidIds = dealt.slice(first);
    const sections: Prisma.AttemptSectionCreateWithoutAttemptInput[] = [
      { kind: 'QUIZ', questionIds: quizIds, maxScore: quizIds.length },
      { kind: 'RAPID_FIRE', questionIds: rapidIds, maxScore: rapidIds.length },
    ];
    if (challenge) {
      sections.push({ kind: 'CODING', questionIds: [challenge.id], maxScore: challenge.tests.length });
    }
    const now = Date.now();
    const created = await tx.assessmentAttempt.create({
      data: {
        userId,
        assessmentId: assessment.id,
        startedAt: new Date(now),
        deadlineAt: new Date(now + (assessment.timeLimit ?? BOSS_DEFAULTS.minutes) * 60_000),
        sections: { create: sections },
      },
      select: { id: true },
    });
    return created.id;
  });
  return readAttempt(userId, attemptId);
}

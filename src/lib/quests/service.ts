import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, forbidden, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile } from '@/lib/progress/service';
import {
  BONUS_XP,
  countDistinct,
  normalizeProofUrl,
  parseRule,
  periodKey,
  periodWindow,
  type BonusCategory,
} from './rules';
import type { DecisionInput, SubmitInput } from './schemas';
import type { QuestDTO, ReviewItemDTO, SubmissionDTO } from './types';

/**
 * Proof-based XP on the server.
 *
 * - AUTO quests are completed by events the server recorded itself, counted
 *   here from ActivityLog. Claiming re-checks the count inside the same
 *   transaction that grants the XP, and the (user, quest, period) unique key
 *   makes a second claim impossible even under concurrent requests.
 * - EVIDENCE quests and bonus achievements need a reviewer. Approval is a
 *   conditional update on a PENDING row, so a submission is decided once.
 * - Every grant goes through applyActivity, so ActivityLog is the audit trail
 *   and carries the quest or submission id as its proof.
 */

const submissionSelect = {
  id: true,
  category: true,
  questId: true,
  periodKey: true,
  title: true,
  url: true,
  description: true,
  status: true,
  reviewNote: true,
  reviewedAt: true,
  xpAwarded: true,
  createdAt: true,
} as const;

type SubmissionRow = Prisma.SubmissionGetPayload<{ select: typeof submissionSelect }>;

function toSubmissionDTO(s: SubmissionRow): SubmissionDTO {
  return {
    ...s,
    reviewedAt: s.reviewedAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
  };
}

export async function listQuests(userId: string, now: Date = new Date()): Promise<QuestDTO[]> {
  const quests = await prisma.quest.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { key: 'asc' }],
  });

  const keys = new Map(quests.map((q) => [q.id, periodKey(q.period, now)]));
  const actions = [
    ...new Set(quests.map((q) => parseRule(q.rule)?.action).filter(Boolean)),
  ] as string[];
  const earliest = quests.reduce(
    (min, q) => Math.min(min, periodWindow(q.period, now).start.getTime()),
    now.getTime()
  );

  const [events, claims, submissions] = await Promise.all([
    actions.length
      ? prisma.activityLog.findMany({
          where: { userId, action: { in: actions }, createdAt: { gte: new Date(earliest) } },
          select: { action: true, details: true, createdAt: true },
          take: 5000,
        })
      : Promise.resolve([]),
    prisma.userQuest.findMany({
      where: { userId, questId: { in: quests.map((q) => q.id) } },
      select: { questId: true, periodKey: true, claimedAt: true },
    }),
    prisma.submission.findMany({
      where: { userId, questId: { in: quests.map((q) => q.id) } },
      orderBy: { createdAt: 'desc' },
      select: submissionSelect,
    }),
  ]);

  return quests.map((q) => {
    const key = keys.get(q.id)!;
    const claimed = claims.some((c) => c.questId === q.id && c.periodKey === key);
    const base = {
      id: q.id,
      key: q.key,
      title: q.title,
      description: q.description,
      reward: q.reward,
      verification: q.verification,
      period: q.period,
      periodKey: key,
      evidenceHint: q.evidenceHint,
    };

    if (q.verification === 'AUTO') {
      const rule = parseRule(q.rule);
      const { start, end } = periodWindow(q.period, now);
      const inWindow = events.filter((e) => e.createdAt >= start && e.createdAt < end);
      const current = rule ? Math.min(rule.count, countDistinct(inWindow, rule.action)) : 0;
      const target = rule?.count ?? 1;
      return {
        ...base,
        progress: { current, target, action: rule?.action ?? null },
        status: claimed ? 'claimed' : current >= target ? 'ready' : 'in_progress',
        submission: null,
      };
    }

    const latest = submissions.find((s) => s.questId === q.id && s.periodKey === key) ?? null;
    return {
      ...base,
      progress: null,
      status: claimed
        ? 'claimed'
        : latest?.status === 'PENDING'
          ? 'pending'
          : latest?.status === 'REJECTED'
            ? 'rejected'
            : 'open',
      submission: latest ? toSubmissionDTO(latest) : null,
    };
  });
}

export async function claimQuest(userId: string, questId: string, now: Date = new Date()) {
  const quest = await prisma.quest.findFirst({ where: { id: questId, active: true } });
  if (!quest) throw notFound('Quest not found');
  if (quest.verification !== 'AUTO') {
    throw badRequest('This quest is approved by a reviewer. Submit your proof instead.');
  }
  const rule = parseRule(quest.rule);
  if (!rule) throw badRequest('This quest has no rule to check');

  const key = periodKey(quest.period, now);
  const { start, end } = periodWindow(quest.period, now);

  await prisma.$transaction(async (tx) => {
    const rows = await tx.activityLog.findMany({
      where: { userId, action: rule.action, createdAt: { gte: start, lt: end } },
      select: { action: true, details: true },
      take: 5000,
    });
    const done = countDistinct(rows, rule.action);
    if (done < rule.count) {
      throw badRequest(`Not done yet: ${done} of ${rule.count}.`);
    }

    await ensureProfile(tx, userId);
    try {
      await tx.userQuest.create({
        data: {
          userId,
          questId,
          periodKey: key,
          status: 'COMPLETED',
          completedAt: now,
          claimedAt: now,
          xpAwarded: quest.reward,
        },
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002')
        throw conflict('Already claimed for this period');
      throw e;
    }
    await applyActivity(tx, userId, {
      action: 'quest.claimed',
      xp: quest.reward,
      details: { questId, key: quest.key, periodKey: key, verification: 'AUTO', evidence: done },
    });
  });
}

export async function submitProof(
  userId: string,
  input: SubmitInput,
  now: Date = new Date()
): Promise<SubmissionDTO> {
  let questId: string | null = null;
  let key: string | null = null;

  if (input.category === 'QUEST') {
    const quest = await prisma.quest.findFirst({
      where: { id: input.questId ?? '', active: true },
      select: { id: true, verification: true, period: true },
    });
    if (!quest) throw notFound('Quest not found');
    if (quest.verification !== 'EVIDENCE') {
      throw badRequest(
        'This quest completes itself from your activity; there is nothing to submit.'
      );
    }
    questId = quest.id;
    key = periodKey(quest.period, now);
    const already = await prisma.userQuest.findUnique({
      where: { userId_questId_periodKey: { userId, questId, periodKey: key } },
      select: { id: true },
    });
    if (already) throw conflict('Already completed for this period');
  }

  try {
    const row = await prisma.submission.create({
      data: {
        userId,
        category: input.category,
        questId,
        periodKey: key,
        title: input.title,
        url: input.url,
        urlKey: normalizeProofUrl(input.url),
        description: input.description,
      },
      select: submissionSelect,
    });
    return toSubmissionDTO(row);
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      throw conflict(
        questId
          ? 'You already have a submission waiting for this quest.'
          : 'That link has already been submitted. Each piece of work counts once.'
      );
    }
    throw e;
  }
}

export async function listMySubmissions(userId: string): Promise<SubmissionDTO[]> {
  const rows = await prisma.submission.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: submissionSelect,
  });
  return rows.map(toSubmissionDTO);
}

/* ── review ────────────────────────────────────────────────────────────────── */

export function xpFor(category: string, questReward: number | null): number {
  if (category === 'QUEST') return questReward ?? 0;
  return BONUS_XP[category as BonusCategory] ?? 0;
}

export async function listReviewQueue(
  reviewerId: string,
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
): Promise<ReviewItemDTO[]> {
  const rows = await prisma.submission.findMany({
    where: { status },
    orderBy: { createdAt: status === 'PENDING' ? 'asc' : 'desc' },
    take: 200,
    select: {
      ...submissionSelect,
      userId: true,
      user: { select: { name: true, email: true, college: true, year: true } },
      quest: { select: { title: true, reward: true } },
      reviewer: { select: { name: true } },
    },
  });
  return rows.map((r) => ({
    ...toSubmissionDTO(r),
    student: { name: r.user.name, email: r.user.email, college: r.user.college, year: r.user.year },
    questTitle: r.quest?.title ?? null,
    xp: r.status === 'APPROVED' ? r.xpAwarded : xpFor(r.category, r.quest?.reward ?? null),
    reviewerName: r.reviewer?.name ?? null,
    isOwn: r.userId === reviewerId,
  }));
}

export async function decide(reviewerId: string, submissionId: string, input: DecisionInput) {
  await prisma.$transaction(async (tx) => {
    const sub = await tx.submission.findUnique({
      where: { id: submissionId },
      select: {
        id: true,
        userId: true,
        status: true,
        category: true,
        questId: true,
        periodKey: true,
        url: true,
        quest: { select: { reward: true, key: true } },
      },
    });
    if (!sub) throw notFound('Submission not found');
    if (sub.userId === reviewerId) throw forbidden('You cannot review your own submission');

    const approve = input.decision === 'approve';
    const xp = approve ? xpFor(sub.category, sub.quest?.reward ?? null) : 0;

    // Conditional on PENDING: two reviewers clicking at once decide it once.
    const { count } = await tx.submission.updateMany({
      where: { id: sub.id, status: 'PENDING' },
      data: {
        status: approve ? 'APPROVED' : 'REJECTED',
        reviewerId,
        reviewNote: input.note?.trim() || null,
        reviewedAt: new Date(),
        xpAwarded: xp,
      },
    });
    if (count === 0) throw conflict('Someone has already reviewed this submission');
    if (!approve) return;

    await ensureProfile(tx, sub.userId);
    if (sub.questId && sub.periodKey) {
      await tx.userQuest.upsert({
        where: {
          userId_questId_periodKey: {
            userId: sub.userId,
            questId: sub.questId,
            periodKey: sub.periodKey,
          },
        },
        create: {
          userId: sub.userId,
          questId: sub.questId,
          periodKey: sub.periodKey,
          status: 'COMPLETED',
          completedAt: new Date(),
          claimedAt: new Date(),
          xpAwarded: xp,
        },
        update: {},
      });
    }
    await applyActivity(tx, sub.userId, {
      action: 'submission.approved',
      xp,
      details: {
        submissionId: sub.id,
        category: sub.category,
        questKey: sub.quest?.key ?? null,
        url: sub.url,
        reviewerId,
      },
    });
  });
}

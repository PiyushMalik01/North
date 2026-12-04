import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile, lockUser } from '@/lib/progress/service';
import { playDay } from '@/lib/play/rules';
import { runDays } from '@/lib/play/run';
import {
  QUEST_RULES,
  periodBounds,
  stateOf,
  type QuestDTO,
  type QuestMetric,
  type QuestPeriod,
} from '@/lib/quests/rules';

type Tx = Prisma.TransactionClient | PrismaClient;

// Explicit lists, so the XP a claim pays (`quest.claimed`) never feeds a metric.
const DONE = ['lesson.completed', 'material.completed'];
const SAT = ['assessment.passed', 'assessment.attempted'];
const ACTIVE = [...DONE, ...SAT, 'course.completed'];

async function count(tx: Tx, userId: string, actions: string[], since: Date | null) {
  return tx.activityLog.count({
    where: { userId, action: { in: actions }, ...(since ? { createdAt: { gte: since } } : {}) },
  });
}

/** One learner's number for one metric over the current period. */
async function measure(
  tx: Tx,
  userId: string,
  metric: QuestMetric,
  period: QuestPeriod,
  now: Date
): Promise<number> {
  const { start: since, end } = periodBounds(period, now);
  switch (metric) {
    case 'lessons': {
      // Ticks still standing, not events: un-ticking an old lesson must not cancel a new one.
      const ticked = since ? { completedAt: { gte: since } } : {};
      const [lessons, materials] = await Promise.all([
        tx.userContentProgress.count({ where: { userId, ...ticked } }),
        tx.userMaterialProgress.count({ where: { userId, ...ticked } }),
      ]);
      return lessons + materials;
    }
    case 'testsSat':
      return count(tx, userId, SAT, since);
    case 'testsPassed':
      return count(tx, userId, ['assessment.passed'], since);
    case 'activeDays': {
      const rows = await tx.$queryRaw<{ n: bigint }[]>`
        SELECT COUNT(DISTINCT date_trunc('day', "createdAt" + interval '5 hours 30 minutes'))::bigint AS n
        FROM "ActivityLog"
        WHERE "userId" = ${userId} AND action = ANY(${ACTIVE}) AND "createdAt" >= ${since}`;
      return Number(rows[0]?.n ?? 0);
    }
    case 'skillsProven':
      return tx.userSkillProgress.count({ where: { userId, completedAt: { not: null } } });
    case 'runs':
      return runDays(tx, userId, now);
    case 'echoesRight': {
      // Sunday relight cards were not due, so they do not count. Raw, because a JSON NOT filter drops rows without the key.
      const rows = await tx.$queryRaw<{ n: bigint }[]>`
        SELECT COUNT(*)::bigint AS n FROM "PlayPrompt"
        WHERE "userId" = ${userId} AND kind = 'ECHO' AND correct = true AND "answeredAt" >= ${since}
          AND answer->>'relight' IS DISTINCT FROM 'true'`;
      return Number(rows[0]?.n ?? 0);
    }
    case 'oneShotsSolved':
      return tx.dailyPuzzleAttempt.count({
        where: {
          userId,
          solved: true,
          puzzle: { kind: 'PREDICT', day: { gte: playDay(since!), lt: playDay(end!) } },
        },
      });
  }
}

export async function listQuests(userId: string, now = new Date()): Promise<QuestDTO[]> {
  const rows = await prisma.quest.findMany({
    where: { key: { in: Object.keys(QUEST_RULES) } },
    include: { userQuests: { where: { userId }, select: { completedAt: true } } },
    orderBy: { reward: 'asc' },
  });

  // One query per distinct (metric, period), however many quests share it.
  const pairs = [
    ...new Set(rows.map((q) => `${QUEST_RULES[q.key].metric}:${QUEST_RULES[q.key].period}`)),
  ];
  const values = new Map(
    await Promise.all(
      pairs.map(async (pair) => {
        const [metric, period] = pair.split(':') as [QuestMetric, QuestPeriod];
        return [pair, await measure(prisma, userId, metric, period, now)] as const;
      })
    )
  );

  return rows.map((q) => {
    const rule = QUEST_RULES[q.key];
    const { start, end } = periodBounds(rule.period, now);
    const progress = Math.min(values.get(`${rule.metric}:${rule.period}`) ?? 0, rule.target);
    return {
      key: q.key,
      title: q.title,
      description: q.description,
      reward: q.reward,
      period: rule.period,
      progress,
      target: rule.target,
      state: stateOf(progress, rule.target, q.userQuests[0]?.completedAt ?? null, start),
      resetsAt: end?.toISOString() ?? null,
    };
  });
}

/** Pay a reached quest once per period. The server recomputes everything. */
export async function claimQuest(userId: string, key: string): Promise<number> {
  const rule = QUEST_RULES[key];
  const quest = rule ? await prisma.quest.findUnique({ where: { key } }) : null;
  if (!rule || !quest) throw notFound('Quest not found');

  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await ensureProfile(tx, userId);
    const now = new Date();
    const { start } = periodBounds(rule.period, now);

    const existing = await tx.userQuest.findUnique({
      where: { userId_questId: { userId, questId: quest.id } },
      select: { completedAt: true },
    });
    if (existing?.completedAt && (!start || existing.completedAt >= start)) {
      throw conflict('Already claimed');
    }
    if ((await measure(tx, userId, rule.metric, rule.period, now)) < rule.target) {
      throw conflict('Not finished yet');
    }

    const done = { status: 'COMPLETED' as const, completedAt: now };
    await tx.userQuest.upsert({
      where: { userId_questId: { userId, questId: quest.id } },
      update: done,
      create: { userId, questId: quest.id, ...done },
    });
    await applyActivity(tx, userId, {
      action: 'quest.claimed',
      xp: quest.reward,
      details: { key },
    });
    return quest.reward;
  });
}

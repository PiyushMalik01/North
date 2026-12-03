import type { Prisma, PrismaClient } from '@prisma/client';
import { applyActivity, ensureProfile } from '@/lib/progress/service';
import { capPay, playDayStart, PRACTICE_XP_CAP } from '@/lib/play/rules';

type Tx = Prisma.TransactionClient;

/** Practice XP paid so far in the play day of `now`. */
export async function practiceEarned(
  db: Tx | PrismaClient,
  userId: string,
  now: Date
): Promise<number> {
  const { _sum } = await db.activityLog.aggregate({
    where: { userId, action: { startsWith: 'play.' }, createdAt: { gte: playDayStart(now) } },
    _sum: { xpEarned: true },
  });
  return _sum.xpEarned ?? 0;
}

/**
 * The one place practice XP is paid. Call it inside a transaction for every
 * answered practice item, also when it earns nothing: the answer still counts
 * as activity for the day streak.
 *
 * Pays `min(xp, 150 - paid today)`, the day being the IST play day, and logs it
 * under `action`, which must start with `play.` (that prefix is what the cap
 * sums). Returns what it paid and the day's total after it.
 */
export async function awardPractice(
  tx: Tx,
  userId: string,
  args: { action: string; xp: number; details?: Prisma.InputJsonValue }
): Promise<{ paid: number; earned: number; cap: number }> {
  if (!args.action.startsWith('play.')) throw new Error('Practice actions start with "play."');
  await ensureProfile(tx, userId); // takes the learner lock, so the sum below cannot race
  const before = await practiceEarned(tx, userId, new Date());
  const paid = capPay(args.xp, before);
  await applyActivity(tx, userId, { action: args.action, xp: paid, details: args.details });
  return { paid, earned: before + paid, cap: PRACTICE_XP_CAP };
}

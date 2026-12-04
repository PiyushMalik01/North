/**
 * How many social points a vote gives its author, under the daily caps.
 *
 * Each vote row stores the points it actually gave (`points`, -1, 0 or 1), so
 * changing or clearing the vote takes back exactly that. Taking points back
 * does not refund the day's allowance, so voting, unvoting and voting again
 * cannot mint points past the cap.
 */
import type { Prisma } from '@prisma/client';
import { playDay } from '@/lib/play/rules';
import { VOTE_GAIN_PER_DAY, VOTE_LOSS_PER_DAY } from './points';

type Tx = Prisma.TransactionClient;

/** Pure: the points a vote of `value` may give, with what the day has already used. */
export function allowedPoints(value: number, used: { gained: number; lost: number }): number {
  if (value > 0) return used.gained < VOTE_GAIN_PER_DAY ? 1 : 0;
  if (value < 0) return used.lost < VOTE_LOSS_PER_DAY ? -1 : 0;
  return 0;
}

/**
 * Spend the author's allowance for a new vote and return the points it gives.
 * Locks the author's row for the day, so parallel votes cannot both take the
 * last point.
 */
export async function claimVotePoints(tx: Tx, authorId: string, value: number, now = new Date()): Promise<number> {
  if (value === 0) return 0;
  const day = playDay(now);
  await tx.$executeRaw`INSERT INTO "SocialPointDay" ("userId", "day") VALUES (${authorId}, ${day}::date) ON CONFLICT DO NOTHING`;
  const [row] = await tx.$queryRaw<{ gained: number; lost: number }[]>`
    SELECT "gained", "lost" FROM "SocialPointDay" WHERE "userId" = ${authorId} AND "day" = ${day}::date FOR UPDATE`;
  const points = allowedPoints(value, row ?? { gained: 0, lost: 0 });
  if (points > 0) {
    await tx.socialPointDay.update({ where: { userId_day: { userId: authorId, day } }, data: { gained: { increment: 1 } } });
  } else if (points < 0) {
    await tx.socialPointDay.update({ where: { userId_day: { userId: authorId, day } }, data: { lost: { increment: 1 } } });
  }
  return points;
}

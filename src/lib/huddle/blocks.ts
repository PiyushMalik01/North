import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type Db = Prisma.TransactionClient;
import { forbidden } from '@/lib/api/errors';

/** One answer for every refused chat action, so it never says why. */
export const refused = () => forbidden('You cannot do that.');

/** The other person when a thread has exactly two participants, whatever its type; else null. */
export function pairOther(participants: { userId: string }[], meId: string): string | null {
  if (participants.length !== 2) return null;
  return participants.find((p) => p.userId !== meId)?.userId ?? null;
}

/** True when either person has blocked the other. */
export async function blockedBetween(a: string, b: string, db: Db = prisma): Promise<boolean> {
  const hit = await db.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    },
    select: { id: true },
  });
  return !!hit;
}

/** Every id must be an active user with no block in either direction. */
export async function assertCanChatWith(meId: string, ids: string[], db: Db = prisma): Promise<void> {
  const [active, blocks] = await Promise.all([
    db.user.count({ where: { id: { in: ids }, status: 'ACTIVE' } }),
    db.userBlock.count({
      where: {
        OR: [
          { blockerId: meId, blockedId: { in: ids } },
          { blockerId: { in: ids }, blockedId: meId },
        ],
      },
    }),
  ]);
  if (active !== ids.length || blocks > 0) throw refused();
}

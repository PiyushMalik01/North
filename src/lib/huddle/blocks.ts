import { prisma } from '@/lib/prisma';
import { forbidden } from '@/lib/api/errors';

/** One answer for every refused chat action, so it never says why. */
export const refused = () => forbidden('You cannot do that.');

/** True when either person has blocked the other. */
export async function blockedBetween(a: string, b: string): Promise<boolean> {
  const hit = await prisma.userBlock.findFirst({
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
export async function assertCanChatWith(meId: string, ids: string[]): Promise<void> {
  const [active, blocks] = await Promise.all([
    prisma.user.count({ where: { id: { in: ids }, status: 'ACTIVE' } }),
    prisma.userBlock.count({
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

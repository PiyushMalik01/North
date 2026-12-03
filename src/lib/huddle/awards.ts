import type { AwardKind, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { AWARDS_PER_DAY } from '@/lib/huddle/points';
import type { AwardInfo } from '@/lib/huddle/types';

type Db = Prisma.TransactionClient | typeof prisma;

export function utcDayStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function awardsGivenToday(db: Db, giverId: string): Promise<number> {
  return db.award.count({ where: { giverId, createdAt: { gte: utcDayStart() } } });
}

export async function awardsLeftToday(giverId: string): Promise<number> {
  return Math.max(0, AWARDS_PER_DAY - (await awardsGivenToday(prisma, giverId)));
}

/** Award counts and my own award for a page of posts or a comment tree: two queries, however many ids. */
export async function loadAwards(
  meId: string,
  ids: { postIds?: string[]; commentIds?: string[] }
): Promise<(id: string) => AwardInfo> {
  const or: Prisma.AwardWhereInput[] = [];
  if (ids.postIds?.length) or.push({ postId: { in: ids.postIds } });
  if (ids.commentIds?.length) or.push({ commentId: { in: ids.commentIds } });
  const counts = new Map<string, { kind: AwardKind; count: number }[]>();
  const mine = new Map<string, AwardKind>();
  if (or.length) {
    const [groups, own] = await Promise.all([
      prisma.award.groupBy({ by: ['postId', 'commentId', 'kind'], where: { OR: or }, _count: { _all: true } }),
      prisma.award.findMany({
        where: { giverId: meId, OR: or },
        select: { postId: true, commentId: true, kind: true },
      }),
    ]);
    for (const g of groups) {
      const key = (g.postId ?? g.commentId)!;
      counts.set(key, [...(counts.get(key) ?? []), { kind: g.kind, count: g._count._all }]);
    }
    for (const a of own) mine.set((a.postId ?? a.commentId)!, a.kind);
  }
  return (id) => ({ awards: counts.get(id) ?? [], myAward: mine.get(id) ?? null });
}

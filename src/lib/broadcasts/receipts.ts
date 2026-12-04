import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

/** The inbox key a broadcast's first fan-out uses (see `fanOut`). */
export const broadcastKey = (id: string) => `broadcast:${id}`;

export interface Receipt {
  /** Members the broadcast reached. */
  sent: number;
  /** Of those, how many have opened it, in the inbox or on the college page. */
  read: number;
}

/**
 * Read receipts come from the inbox rows the fan-out already writes: one
 * `Notification` per member, keyed `broadcast:<id>`, whose `readAt` is set when
 * the member opens it. No second table to keep in step.
 */
export async function receiptsFor(ids: string[]): Promise<Map<string, Receipt>> {
  const out = new Map<string, Receipt>();
  if (ids.length === 0) return out;
  const keys = ids.map(broadcastKey);
  const rows = await prisma.$queryRaw<{ key: string; sent: number; read: number }[]>(Prisma.sql`
    SELECT "key", COUNT(*)::int AS sent, COUNT("readAt")::int AS read
    FROM "Notification"
    WHERE "key" IN (${Prisma.join(keys)})
    GROUP BY "key"`);
  for (const r of rows) out.set(r.key.slice('broadcast:'.length), { sent: r.sent, read: r.read });
  return out;
}

/** Marks the caller's copies of these broadcasts as read. Returns how many changed. */
export async function markBroadcastsRead(userId: string, ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const { count } = await prisma.notification.updateMany({
    where: { userId, key: { in: ids.map(broadcastKey) }, readAt: null },
    data: { readAt: new Date() },
  });
  return count;
}

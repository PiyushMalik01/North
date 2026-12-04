import type { Broadcast } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { notify } from '@/lib/notifications/service';

export const BATCH = 100;

type Fan = Pick<Broadcast, 'id' | 'collegeId' | 'authorId' | 'kind' | 'title' | 'body'>;

const text = (b: Fan) => (b.body.length > 200 ? `${b.body.slice(0, 197)}...` : b.body);

/**
 * Notify every ACTIVE member of the college except the author who has no
 * message with this key yet. Keys make a repeat or a racing run harmless; the
 * "none" filter keeps a retry cheap. Returns how many were newly notified.
 */
export async function fanOut(b: Fan, reminder = false): Promise<number> {
  const key = `${reminder ? 'broadcast-remind' : 'broadcast'}:${b.id}`;
  const college = await prisma.college.findUnique({ where: { id: b.collegeId }, select: { name: true } });
  const title = reminder ? `Reminder: ${b.title}` : b.title;
  const kind = reminder ? 'REMINDER' : b.kind === 'ANNOUNCEMENT' ? 'SYSTEM' : 'SOCIAL';
  const body = `${college?.name ?? 'Your college'}: ${text(b)}`;
  let sent = 0;
  for (;;) {
    const members = await prisma.collegeMember.findMany({
      where: {
        collegeId: b.collegeId,
        status: 'ACTIVE',
        ...(b.authorId ? { userId: { not: b.authorId } } : {}),
        user: { status: 'ACTIVE', notifications: { none: { key } } },
      },
      select: { userId: true },
      orderBy: { userId: 'asc' },
      take: BATCH,
    });
    if (members.length === 0) return sent;
    const rows = await Promise.all(
      members.map((m) => notify(m.userId, { kind, title, body, link: '/huddle/college', key }))
    );
    const made = rows.filter(Boolean).length;
    sent += made;
    // Nothing new in a full batch means a duplicate-only loop: stop instead of spinning.
    if (made === 0) return sent;
  }
}

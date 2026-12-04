/**
 * The inbox: personal notifications and platform announcements.
 *
 * `notify` is the one way to put a message in a learner's inbox. Other parts
 * of the app (reminders, college broadcasts, the play layer) call it; nothing
 * on the client can create a notification. It never pays XP.
 */
import { Prisma, type NotificationKind } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  BODY_MAX,
  KEY_MAX,
  TITLE_MAX,
  isInternalLink,
  type InboxEntry,
  type InboxPayload,
} from './types';

export interface NotifyInput {
  kind: NotificationKind;
  title: string;
  body: string;
  /** In-app path, for example `/skills/react`. Outside addresses are refused. */
  link?: string | null;
  /** A repeat with the same key for the same learner is a no-op. */
  key?: string | null;
}

/** How many messages of each source the inbox returns. */
export const INBOX_LIMIT = 50;

/** Personal notifications older than this many rows are pruned on write. */
export const KEEP_PER_USER = 200;

function clean(input: NotifyInput) {
  const title = input.title.trim().slice(0, TITLE_MAX);
  const body = input.body.trim().slice(0, BODY_MAX);
  if (!title) throw new Error('notify: a title is required');
  const link = input.link?.trim() || null;
  if (link && !isInternalLink(link)) throw new Error('notify: link must be an in-app path');
  const key = input.key?.trim() || null;
  if (key && key.length > KEY_MAX) throw new Error('notify: key is too long');
  return { kind: input.kind, title, body, link, key };
}

/**
 * Put one message in one learner's inbox.
 *
 * Returns the new row, or null when `key` was already used for this learner
 * (so a scheduled job can run twice without sending twice).
 */
export async function notify(userId: string, input: NotifyInput) {
  const data = clean(input);
  try {
    const row = await prisma.notification.create({ data: { userId, ...data } });
    // Occasionally trim the oldest rows so one learner's inbox stays bounded.
    if (Math.random() < 0.05) void prune(userId).catch(() => {});
    return row;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') return null;
    throw err;
  }
}

/** Keep only the newest `KEEP_PER_USER` notifications of one learner. */
export async function prune(userId: string): Promise<number> {
  const cutoff = await prisma.notification.findFirst({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: KEEP_PER_USER - 1,
    select: { createdAt: true },
  });
  if (!cutoff) return 0;
  const { count } = await prisma.notification.deleteMany({
    where: { userId, createdAt: { lt: cutoff.createdAt } },
  });
  return count;
}

/** The learner's inbox, newest first, with the unread count across both sources. */
export async function readInbox(userId: string, now = new Date()): Promise<InboxPayload> {
  const published = { publishedAt: { lte: now } };
  const [personal, announcements, unreadPersonal, totalAnnouncements, readAnnouncements] =
    await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: INBOX_LIMIT,
      }),
      prisma.announcement.findMany({
        where: published,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        take: INBOX_LIMIT,
        include: { reads: { where: { userId }, select: { readAt: true } } },
      }),
      prisma.notification.count({ where: { userId, readAt: null } }),
      prisma.announcement.count({ where: published }),
      prisma.announcementRead.count({ where: { userId, announcement: published } }),
    ]);

  const items: InboxEntry[] = [
    ...personal.map(
      (n): InboxEntry => ({
        id: `n:${n.id}`,
        source: 'personal',
        kind: n.kind,
        title: n.title,
        body: n.body,
        link: n.link,
        at: n.createdAt.toISOString(),
        read: n.readAt !== null,
      })
    ),
    ...announcements.map(
      (a): InboxEntry => ({
        id: `a:${a.id}`,
        source: 'announcement',
        kind: a.kind,
        title: a.title,
        body: a.body,
        link: a.link,
        at: a.publishedAt.toISOString(),
        read: a.reads.length > 0,
      })
    ),
  ].sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0));

  return { items, unread: unreadPersonal + (totalAnnouncements - readAnnouncements) };
}

/** Split inbox ids (`n:` and `a:`) into the two tables' ids. Unknown prefixes are ignored. */
export function splitIds(ids: string[]): { personal: string[]; announcements: string[] } {
  const personal: string[] = [];
  const announcements: string[] = [];
  for (const id of ids) {
    if (id.startsWith('n:')) personal.push(id.slice(2));
    else if (id.startsWith('a:')) announcements.push(id.slice(2));
  }
  return { personal, announcements };
}

/** Mark the given inbox ids read, or everything when `ids` is 'all'. Only the learner's own rows change. */
export async function markRead(
  userId: string,
  ids: string[] | 'all',
  now = new Date()
): Promise<void> {
  if (ids === 'all') {
    await prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    });
    const open = await prisma.announcement.findMany({
      where: { publishedAt: { lte: now }, reads: { none: { userId } } },
      select: { id: true },
    });
    if (open.length > 0) {
      await prisma.announcementRead.createMany({
        data: open.map((a) => ({ userId, announcementId: a.id, readAt: now })),
        skipDuplicates: true,
      });
    }
    return;
  }

  const { personal, announcements } = splitIds(ids);
  if (personal.length > 0) {
    await prisma.notification.updateMany({
      where: { userId, id: { in: personal }, readAt: null },
      data: { readAt: now },
    });
  }
  if (announcements.length > 0) {
    const live = await prisma.announcement.findMany({
      where: { id: { in: announcements }, publishedAt: { lte: now } },
      select: { id: true },
    });
    if (live.length > 0) {
      await prisma.announcementRead.createMany({
        data: live.map((a) => ({ userId, announcementId: a.id, readAt: now })),
        skipDuplicates: true,
      });
    }
  }
}

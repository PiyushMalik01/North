import type { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { forbidden, notFound } from '@/lib/api/errors';
import { decodeCursor, encodeCursor } from '@/lib/doubts/cursor';
import { fanOut } from './fanout';
import type { BroadcastInput } from './schemas';

export interface Actor {
  id: string;
  role: Role;
}

export const PAGE = 20;

export async function collegeIdOf(slug: string): Promise<string> {
  const college = await prisma.college.findFirst({ where: { slug: slug.slice(0, 100), status: 'APPROVED' }, select: { id: true } });
  if (!college) throw notFound('College not found');
  return college.id;
}

async function standing(actor: Actor, collegeId: string) {
  const m = await prisma.collegeMember.findUnique({ where: { userId: actor.id } });
  const mine = m?.collegeId === collegeId && m.status === 'ACTIVE' ? m : null;
  return { platform: actor.role === 'ADMIN', role: mine?.role ?? null };
}

/** Admins post either kind, teachers research help only. Fan-out failure is left for the cron to finish. */
export async function createBroadcast(actor: Actor, collegeId: string, input: BroadcastInput) {
  const s = await standing(actor, collegeId);
  const ok =
    s.platform ||
    s.role === 'COLLEGE_ADMIN' ||
    (s.role === 'TEACHER' && input.kind === 'RESEARCH_HELP');
  if (!ok) throw forbidden('You cannot post this kind of broadcast');
  const row = await prisma.broadcast.create({
    data: { collegeId, authorId: actor.id, kind: input.kind, title: input.title, body: input.body, remindAt: input.remindAt ?? null },
  });
  try {
    await fanOut(row);
    await prisma.broadcast.update({ where: { id: row.id }, data: { sentAt: new Date() } });
  } catch (err) {
    console.error('[broadcast:fanout]', row.id, err);
  }
  return row.id;
}

/** Members and platform admins only; everyone else sees a 404. */
export async function listBroadcasts(actor: Actor, collegeId: string, cursor?: string) {
  const s = await standing(actor, collegeId);
  if (!s.platform && !s.role) throw notFound('College not found');
  const at = cursor ? decodeCursor(cursor) : null;
  const rows = await prisma.broadcast.findMany({
    where: {
      collegeId,
      ...(at ? { OR: [{ createdAt: { lt: at.at } }, { createdAt: at.at, id: { lt: at.id } }] } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    select: {
      id: true,
      kind: true,
      title: true,
      body: true,
      remindAt: true,
      sentAt: true,
      createdAt: true,
      authorId: true,
      author: { select: { name: true, image: true } },
    },
  });
  const page = rows.slice(0, PAGE);
  const last = page[page.length - 1];
  return {
    items: page.map(({ author, ...b }) => ({ ...b, authorName: author?.name ?? null, authorImage: author?.image ?? null })),
    nextCursor: rows.length > PAGE && last ? encodeCursor({ at: last.createdAt, id: last.id }) : null,
  };
}

/** The author, the college's admin, or a platform admin. Messages already sent stay in inboxes. */
export async function deleteBroadcast(actor: Actor, collegeId: string, id: string) {
  const b = await prisma.broadcast.findFirst({ where: { id, collegeId }, select: { authorId: true } });
  const s = await standing(actor, collegeId);
  if (!b || (!s.platform && !s.role)) throw notFound('Broadcast not found');
  if (!s.platform && s.role !== 'COLLEGE_ADMIN' && b.authorId !== actor.id) throw forbidden('Only the author or a college admin can delete this');
  await prisma.broadcast.deleteMany({ where: { id } });
}

const STALE_MS = 2 * 60 * 1000;
const REMIND_WINDOW_MS = 48 * 60 * 60 * 1000;
const PER_RUN = 5;

/** Cron work: finish stuck fan-outs, then send due reminders. Safe to run twice. */
export async function runBroadcastJobs(now: Date = new Date()) {
  const stuck = await prisma.broadcast.findMany({
    where: { sentAt: null, createdAt: { lt: new Date(now.getTime() - STALE_MS) } },
    orderBy: { createdAt: 'asc' },
    take: PER_RUN,
  });
  let finished = 0;
  for (const b of stuck) {
    await fanOut(b);
    await prisma.broadcast.updateMany({ where: { id: b.id, sentAt: null }, data: { sentAt: new Date() } });
    finished++;
  }
  // shortcut: a reminder is only retried for 48h after remindAt, so a longer outage skips it.
  const due = await prisma.broadcast.findMany({
    where: { sentAt: { not: null }, remindAt: { lte: now, gt: new Date(now.getTime() - REMIND_WINDOW_MS) } },
    orderBy: { remindAt: 'asc' },
    take: PER_RUN,
  });
  let reminded = 0;
  for (const b of due) reminded += await fanOut(b, true);
  return { finished, reminded };
}

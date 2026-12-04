import type { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { decodeCursor, encodeCursor } from '@/lib/doubts/cursor';
import { fanOut } from './fanout';
import { receiptsFor } from './receipts';
import type { BroadcastInput } from './schemas';

export interface Actor {
  id: string;
  role: Role;
}

export const PAGE = 20;

export async function collegeIdOf(slug: string): Promise<string> {
  const college = await prisma.college.findFirst({
    where: { slug: slug.slice(0, 100), status: 'APPROVED' },
    select: { id: true },
  });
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
  const row = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'broadcast:post:' + actor.id}))`;
    const dup = await tx.broadcast.findFirst({
      where: {
        authorId: actor.id,
        collegeId,
        title: input.title,
        body: input.body,
        createdAt: { gt: new Date(Date.now() - 60_000) },
      },
      select: { id: true },
    });
    if (dup) throw conflict('You just posted this');
    return tx.broadcast.create({
      data: {
        collegeId,
        authorId: actor.id,
        kind: input.kind,
        title: input.title,
        body: input.body,
        remindAt: input.remindAt ?? null,
      },
    });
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
      ...(at
        ? { OR: [{ createdAt: { lt: at.at } }, { createdAt: at.at, id: { lt: at.id } }] }
        : {}),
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
  // Read receipts are for the people who post: platform and college admins see
  // them on every broadcast, a teacher on their own.
  const staff = s.platform || s.role === 'COLLEGE_ADMIN';
  const counted = page.filter((b) => staff || b.authorId === actor.id).map((b) => b.id);
  const receipts = await receiptsFor(counted);
  return {
    items: page.map(({ author, ...b }) => ({
      ...b,
      authorName: author?.name ?? null,
      authorImage: author?.image ?? null,
      receipt: counted.includes(b.id) ? (receipts.get(b.id) ?? { sent: 0, read: 0 }) : null,
    })),
    nextCursor:
      rows.length > PAGE && last ? encodeCursor({ at: last.createdAt, id: last.id }) : null,
  };
}

/** The author, the college's admin, or a platform admin. Messages already sent stay in inboxes. */
export async function deleteBroadcast(actor: Actor, collegeId: string, id: string) {
  const b = await prisma.broadcast.findFirst({
    where: { id, collegeId },
    select: { authorId: true },
  });
  const s = await standing(actor, collegeId);
  if (!b || (!s.platform && !s.role)) throw notFound('Broadcast not found');
  if (!s.platform && s.role !== 'COLLEGE_ADMIN' && b.authorId !== actor.id)
    throw forbidden('Only the author or a college admin can delete this');
  await prisma.broadcast.deleteMany({ where: { id } });
}

const STALE_MS = 2 * 60 * 1000;
const PER_RUN = 5;
// Look past this many so a few failing broadcasts cannot fill every slot.
const SCAN = 25;

/** Run one section of the cron; a failure is logged and the next section still runs. */
async function guarded<T>(name: string, fallback: T, job: () => Promise<T>): Promise<T> {
  try {
    return await job();
  } catch (err) {
    console.error(`[broadcast:${name}]`, err);
    return fallback;
  }
}

/** Cron work: finish stuck fan-outs, then send due reminders. Safe to run twice; one bad broadcast never blocks the rest. */
export async function runBroadcastJobs(now: Date = new Date()) {
  const stuck = await prisma.broadcast.findMany({
    where: { sentAt: null, createdAt: { lt: new Date(now.getTime() - STALE_MS) } },
    orderBy: { createdAt: 'asc' },
    take: SCAN,
  });
  let finished = 0;
  for (const b of stuck) {
    if (finished >= PER_RUN) break;
    finished += await guarded(`finish:${b.id}`, 0, async () => {
      await fanOut(b);
      await prisma.broadcast.updateMany({
        where: { id: b.id, sentAt: null },
        data: { sentAt: new Date() },
      });
      return 1;
    });
  }
  const due = await guarded('due', [], () =>
    prisma.broadcast.findMany({
      where: { sentAt: { not: null }, remindedAt: null, remindAt: { lte: now } },
      orderBy: { remindAt: 'asc' },
      take: SCAN,
    })
  );
  let reminded = 0;
  let done = 0;
  for (const b of due) {
    if (done >= PER_RUN) break;
    reminded += await guarded(`remind:${b.id}`, 0, async () => {
      const n = await fanOut(b, true);
      await prisma.broadcast.update({ where: { id: b.id }, data: { remindedAt: new Date() } });
      done++;
      return n;
    });
  }
  return { finished, reminded };
}

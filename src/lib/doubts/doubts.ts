import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, forbidden } from '@/lib/api/errors';
import { readableTrees } from '@/lib/skills/access';
import { activeMembership, lockDoubt, readableDoubt, type Viewer } from '@/lib/doubts/access';
import { decodeCursor, encodeCursor } from '@/lib/doubts/cursor';
import type { AskInput, ListQuery } from '@/lib/doubts/schemas';

const PAGE = 30;
const person = { select: { id: true, name: true, image: true } } as const;
const ROLE_LABEL = { STUDENT: 'Student', TEACHER: 'Teacher', COLLEGE_ADMIN: 'College admin', CLUB_OWNER: 'Club owner' } as const;

export async function askDoubt(userId: string, input: AskInput) {
  const m = await activeMembership(userId);
  // A node in a tree the asker may not read answers exactly like one that does not exist.
  const node =
    input.nodeId &&
    (await prisma.skillNode.findFirst({
      where: { id: input.nodeId, retiredAt: null, tree: await readableTrees(userId) },
      select: { id: true },
    }));
  if (input.nodeId && !node) {
    throw badRequest('Unknown skill node');
  }
  const d = await prisma.doubt.create({
    data: { collegeId: m.collegeId, askerId: userId, title: input.title, body: input.body, nodeId: input.nodeId },
    select: { id: true },
  });
  return d;
}

export async function listDoubts(viewerId: string, q: ListQuery) {
  const m = await activeMembership(viewerId);
  const cur = q.cursor ? decodeCursor(q.cursor) : null;
  const where: Prisma.DoubtWhereInput = {
    collegeId: m.collegeId,
    ...(q.nodeId ? { nodeId: q.nodeId } : {}),
    ...(q.filter === 'open' ? { resolvedAt: null } : {}),
    ...(q.filter === 'resolved' ? { resolvedAt: { not: null } } : {}),
    ...(q.filter === 'mine' ? { askerId: viewerId } : {}),
    ...(cur ? { OR: [{ createdAt: { lt: cur.at } }, { createdAt: cur.at, id: { lt: cur.id } }] } : {}),
  };
  const rows = await prisma.doubt.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    select: {
      id: true, title: true, body: true, resolvedAt: true, createdAt: true,
      node: { select: { slug: true, name: true } },
      asker: person,
      _count: { select: { answers: true } },
    },
  });
  const page = rows.slice(0, PAGE);
  const last = page[page.length - 1];
  return {
    items: page.map(({ body, _count, ...d }) => ({ ...d, excerpt: body.slice(0, 160), answerCount: _count.answers })),
    nextCursor: rows.length > PAGE ? encodeCursor({ at: last.createdAt, id: last.id }) : null,
  };
}

export async function getDoubt(viewer: Viewer, id: string) {
  const base = await readableDoubt(viewer, id);
  const [full, answers] = await Promise.all([
    prisma.doubt.findUniqueOrThrow({
      where: { id },
      select: { id: true, title: true, body: true, resolvedAt: true, createdAt: true, node: { select: { slug: true, name: true } }, asker: person },
    }),
    prisma.doubtAnswer.findMany({
      where: { doubtId: id },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, body: true, helpfulAt: true, createdAt: true, author: person },
    }),
  ]);
  // A member who has left has no label; their words stay.
  const roles = await prisma.collegeMember.findMany({
    where: { collegeId: base.collegeId, userId: { in: answers.map((a) => a.author.id) } },
    select: { userId: true, role: true },
  });
  const label = new Map(roles.map((r) => [r.userId, ROLE_LABEL[r.role]]));
  const items = answers.map((a) => ({ ...a, authorRole: label.get(a.author.id) ?? null }));
  items.sort((a, b) => Number(!!b.helpfulAt) - Number(!!a.helpfulAt));
  return { ...full, answers: items };
}

/** The asker, while nobody has answered; a platform admin, any time. */
export async function deleteDoubt(viewer: Viewer, id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockDoubt(tx, id);
    const d = await readableDoubt(viewer, id, tx);
    if (viewer.role !== 'ADMIN') {
      if (d.askerId !== viewer.id) throw forbidden('Only the asker can delete this doubt');
      if ((await tx.doubtAnswer.count({ where: { doubtId: id } })) > 0) throw conflict('A doubt with answers cannot be deleted');
    }
    await tx.doubt.delete({ where: { id } });
  });
}

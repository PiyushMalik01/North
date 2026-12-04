import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { CAN_ANSWER, activeMembership, lockDoubt, readableDoubt, type Tx, type Viewer } from '@/lib/doubts/access';
import { notifySafe } from '@/lib/notifications/safe';
import { ensureProfile } from '@/lib/progress/service';

export const MENTOR_POINTS = 5;

/** Teachers and college admins of the doubt's college, never on their own doubt, never once resolved. */
export async function answer(viewer: Viewer, doubtId: string, body: string) {
  const { id, askerId, title } = await prisma.$transaction(async (tx) => {
    await lockDoubt(tx, doubtId);
    const d = await readableDoubt(viewer, doubtId, tx);
    const m = await activeMembership(viewer.id, tx);
    if (m.collegeId !== d.collegeId || !CAN_ANSWER.includes(m.role)) throw forbidden('Only teachers of this college can answer');
    if (d.askerId === viewer.id) throw forbidden('You cannot answer your own doubt');
    if (d.resolvedAt) throw conflict('This doubt is already resolved');
    const created = await tx.doubtAnswer.create({ data: { doubtId, authorId: viewer.id, body }, select: { id: true } });
    return { id: created.id, askerId: d.askerId, title: d.title };
  });
  await notifySafe(askerId, {
    kind: 'SOCIAL',
    title: 'Your doubt was answered',
    body: `Your doubt "${title}" has a new answer.`,
    link: `/huddle/doubts/${doubtId}`,
    key: `doubt:answered:${id}`,
  });
  return { id };
}

/** Lock the answer's doubt, then re-read the answer so a racing helpful mark is seen. */
async function lockedAnswer(tx: Tx, answerId: string) {
  const first = await tx.doubtAnswer.findUnique({ where: { id: answerId }, select: { doubtId: true } });
  if (!first) throw notFound('Answer not found');
  await lockDoubt(tx, first.doubtId);
  const a = await tx.doubtAnswer.findUnique({ where: { id: answerId }, include: { doubt: true } });
  if (!a) throw notFound('Answer not found');
  return a;
}

/** The author, while the answer is not marked helpful. A platform admin may delete any. */
async function ownAnswer(tx: Tx, viewer: Viewer, answerId: string, adminMayAct: boolean) {
  const a = await lockedAnswer(tx, answerId);
  await readableDoubt(viewer, a.doubtId, tx);
  const admin = adminMayAct && viewer.role === 'ADMIN';
  if (a.authorId !== viewer.id && !admin) throw forbidden('Only the author can change this answer');
  if (!admin) {
    // A demoted teacher keeps their answers but can no longer change them.
    const m = await tx.collegeMember.findUnique({ where: { userId: viewer.id } });
    if (!m || m.collegeId !== a.doubt.collegeId || !CAN_ANSWER.includes(m.role)) throw forbidden('Only teachers of this college can change answers');
  }
  if (a.helpfulAt && !admin) throw conflict('A helpful answer cannot be changed');
  return a;
}

export function editAnswer(viewer: Viewer, answerId: string, body: string) {
  return prisma.$transaction(async (tx) => {
    await ownAnswer(tx, viewer, answerId, false);
    await tx.doubtAnswer.update({ where: { id: answerId }, data: { body } });
  });
}

export function deleteAnswer(viewer: Viewer, answerId: string) {
  return prisma.$transaction(async (tx) => {
    const a = await ownAnswer(tx, viewer, answerId, true);
    await tx.doubtAnswer.delete({ where: { id: answerId } });
    // An admin removing the helpful answer reopens the doubt; points already paid stay.
    if (a.helpfulAt) await tx.doubt.update({ where: { id: a.doubtId }, data: { resolvedAt: null } });
  });
}

/**
 * The asker marks one answer helpful: pays its author 5 mentor points, once
 * per doubt. Irreversible by design, so points are never paid twice or taken back.
 */
export async function markHelpful(userId: string, answerId: string): Promise<void> {
  try {
    const { doubtId, authorId, title } = await prisma.$transaction(async (tx) => {
      const a = await lockedAnswer(tx, answerId);
      const m = await tx.collegeMember.findUnique({ where: { userId } });
      if (m?.collegeId !== a.doubt.collegeId || m.status !== 'ACTIVE') throw notFound('Answer not found');
      if (a.doubt.askerId !== userId) throw forbidden('Only the asker can mark an answer helpful');
      if (a.authorId === userId) throw forbidden('You cannot mark your own answer');
      if (a.doubt.resolvedAt || a.helpfulAt) throw conflict('This doubt already has a helpful answer');
      const now = new Date();
      await tx.doubtAnswer.update({ where: { id: answerId }, data: { helpfulAt: now } });
      await tx.doubt.update({ where: { id: a.doubtId }, data: { resolvedAt: now } });
      await ensureProfile(tx, a.authorId);
      await tx.userProfile.update({ where: { userId: a.authorId }, data: { mentorPoints: { increment: MENTOR_POINTS } } });
      return { doubtId: a.doubtId, authorId: a.authorId, title: a.doubt.title };
    });
    await notifySafe(authorId, {
      kind: 'ACHIEVEMENT',
      title: `Your answer helped: +${MENTOR_POINTS} mentor points`,
      body: `The asker marked your answer to "${title}" as helpful. You earned ${MENTOR_POINTS} mentor points.`,
      link: `/huddle/doubts/${doubtId}`,
      key: `doubt:helpful:${doubtId}`,
    });
  } catch (e) {
    // The partial unique index is the backstop behind the lock.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw conflict('This doubt already has a helpful answer');
    throw e;
  }
}

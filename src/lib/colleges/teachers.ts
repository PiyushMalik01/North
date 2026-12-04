import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { notifySafe } from '@/lib/notifications/safe';
import { lockCollege } from '@/lib/colleges/membership';
import { collegeAdminAccess, isPlatformAdmin } from '@/lib/colleges/membership-admin';

const isUniqueViolation = (err: unknown) =>
  typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 'P2002';

/**
 * Ask to teach. With a college, you must be its ACTIVE member and its admins
 * decide; without one, North decides. One pending application at a time.
 */
export async function applyToTeach(userId: string, input: { collegeId?: string; note: string }) {
  if (input.collegeId) {
    const member = await prisma.collegeMember.findUnique({ where: { userId } });
    if (member?.collegeId !== input.collegeId || member.status !== 'ACTIVE') {
      throw forbidden('Only verified members of this college can apply');
    }
    if (member.role === 'TEACHER' || member.role === 'COLLEGE_ADMIN') throw conflict('You already teach here');
  } else {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (user?.role === 'TEACHER' || user?.role === 'ADMIN') throw conflict('You already teach on North');
  }
  if (await prisma.teacherApplication.findFirst({ where: { userId, status: 'PENDING' }, select: { id: true } })) {
    throw conflict('You already have a pending application');
  }
  try {
    return await prisma.teacherApplication.create({
      data: { userId, collegeId: input.collegeId ?? null, note: input.note },
      select: { id: true, collegeId: true, note: true, status: true, createdAt: true },
    });
  } catch (err) {
    // The partial unique index catches two applications sent at once.
    if (isUniqueViolation(err)) throw conflict('You already have a pending application');
    throw err;
  }
}

/** Approve or reject a PENDING application. The role and the status change together. */
export async function decideApplication(actorId: string, id: string, decision: 'APPROVED' | 'REJECTED') {
  const app = await prisma.teacherApplication.findUnique({ where: { id } });
  if (!app) throw notFound('Application not found');
  if (app.userId === actorId) throw forbidden('You cannot decide your own application');

  await prisma.$transaction(async (tx) => {
    // Hold the college so a removal or a leave cannot slip between the checks and the promotion.
    if (app.collegeId) {
      await lockCollege(tx, app.collegeId);
      await collegeAdminAccess(actorId, app.collegeId, tx);
    } else if (!(await isPlatformAdmin(actorId, tx))) {
      throw forbidden('Admin access required');
    }
    const { count } = await tx.teacherApplication.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: decision, decidedById: actorId, decidedAt: new Date() },
    });
    if (count === 0) throw conflict('Already decided');
    if (decision === 'REJECTED') return;

    if (app.collegeId) {
      const member = await tx.collegeMember.findUnique({ where: { userId: app.userId } });
      if (member?.collegeId !== app.collegeId || member.status !== 'ACTIVE') {
        throw conflict('The applicant is no longer a member of this college');
      }
      // Never downgrade a college admin.
      if (member.role !== 'COLLEGE_ADMIN') {
        await tx.collegeMember.update({ where: { userId: app.userId }, data: { role: 'TEACHER' } });
      }
    } else {
      // Never demote a platform admin.
      await tx.user.updateMany({ where: { id: app.userId, role: { not: 'ADMIN' } }, data: { role: 'TEACHER' } });
    }
  });
  const ok = decision === 'APPROVED';
  await notifySafe(app.userId, {
    kind: 'SYSTEM',
    title: ok ? 'You are now a teacher on North' : 'Your teacher application was not approved',
    body: ok ? 'Your application was approved. You can answer doubts and post research help.' : 'Your application to teach was not approved.',
    link: '/huddle/college',
    key: `teacher:decided:${id}`,
  });
}

/**
 * Pending applications. College admins see their own college's; platform admins
 * see the no-college ones, or any college's with `collegeId`. Emails only for platform admins.
 */
export async function listApplications(actorId: string, collegeId?: string) {
  const platform = await isPlatformAdmin(actorId);
  let scope: string | null;
  if (collegeId) {
    await collegeAdminAccess(actorId, collegeId);
    scope = collegeId;
  } else if (platform) {
    scope = null;
  } else {
    const member = await prisma.collegeMember.findUnique({ where: { userId: actorId } });
    if (member?.status !== 'ACTIVE' || member.role !== 'COLLEGE_ADMIN') throw forbidden('College admin access required');
    scope = member.collegeId;
  }
  return prisma.teacherApplication.findMany({
    where: { status: 'PENDING', collegeId: scope },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    // shortcut: first 200 only, add a cursor when the queue outgrows it.
    take: 200,
    select: {
      id: true,
      collegeId: true,
      note: true,
      createdAt: true,
      user: { select: { id: true, name: true, image: true, email: platform } },
    },
  });
}

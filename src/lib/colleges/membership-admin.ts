import type { CollegeRole, MemberStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { notifySafe } from '@/lib/notifications/safe';
import { lockCollege, lockUserMembership } from '@/lib/colleges/membership';

type Db = Prisma.TransactionClient;

export async function isPlatformAdmin(userId: string, db: Db = prisma): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  return user?.role === 'ADMIN' && user.status === 'ACTIVE';
}

/**
 * `{ platform }` when the actor may run this college, else a 403. Read from the
 * database, not the session; writers call it inside their transaction after
 * `lockCollege`, so an admin removed meanwhile cannot act.
 */
export async function collegeAdminAccess(
  actorId: string,
  collegeId: string,
  db: Db = prisma
): Promise<{ platform: boolean }> {
  if (await isPlatformAdmin(actorId, db)) return { platform: true };
  const member = await db.collegeMember.findUnique({ where: { userId: actorId } });
  const ok = member?.collegeId === collegeId && member.status === 'ACTIVE' && member.role === 'COLLEGE_ADMIN';
  if (!ok) throw forbidden('College admin access required');
  return { platform: false };
}

export async function approveMember(actorId: string, collegeId: string, userId: string) {
  const changed = await prisma.$transaction(async (tx) => {
    // User lock before college lock, the same order as leaving.
    await lockUserMembership(tx, userId);
    await lockCollege(tx, collegeId);
    const { platform } = await collegeAdminAccess(actorId, collegeId, tx);
    const { count } = await tx.collegeMember.updateMany({
      where: { userId, collegeId, status: 'PENDING' },
      data: {
        status: 'ACTIVE',
        verifiedBy: platform ? 'PLATFORM_ADMIN' : 'COLLEGE_ADMIN',
        verifiedById: actorId,
        verifiedAt: new Date(),
      },
    });
    if (count > 0) return true;
    const member = await tx.collegeMember.findUnique({ where: { userId } });
    if (member?.collegeId !== collegeId) throw notFound('Member not found');
    throw conflict('Already approved');
  });
  if (!changed) return;
  const college = await prisma.college.findUnique({ where: { id: collegeId }, select: { name: true } });
  await notifySafe(userId, {
    kind: 'SYSTEM',
    title: `You are verified at ${college?.name ?? 'your college'}`,
    body: 'Your membership was approved. Your college page is open to you now.',
    link: '/huddle/college',
    key: `member:approved:${collegeId}:${userId}`,
  });
}

/**
 * Remove a member, or change an ACTIVE member's role. Only a platform admin may
 * grant or take away COLLEGE_ADMIN, so a college admin can never remove the last
 * one; a platform admin may, and can appoint another.
 */
async function changeMember(actorId: string, collegeId: string, userId: string, role: CollegeRole | null) {
  await prisma.$transaction(async (tx) => {
    await lockCollege(tx, collegeId);
    const { platform } = await collegeAdminAccess(actorId, collegeId, tx);
    const member = await tx.collegeMember.findUnique({ where: { userId } });
    if (!member || member.collegeId !== collegeId) throw notFound('Member not found');
    const touchesAdmin = member.role === 'COLLEGE_ADMIN' || role === 'COLLEGE_ADMIN';
    if (touchesAdmin && !platform) throw forbidden('Only North can change a college admin');
    if (role === null) {
      await tx.collegeMember.delete({ where: { userId } });
      return;
    }
    if (member.status !== 'ACTIVE') throw conflict('Approve the member first');
    await tx.collegeMember.update({ where: { userId }, data: { role } });
  });
}

export const removeMember = (actorId: string, collegeId: string, userId: string) =>
  changeMember(actorId, collegeId, userId, null);

export const setMemberRole = (actorId: string, collegeId: string, userId: string, role: CollegeRole) =>
  changeMember(actorId, collegeId, userId, role);

/** Members of a college. Names only: emails are never shown to college admins. */
export async function listMembers(collegeId: string, status?: MemberStatus) {
  return prisma.collegeMember.findMany({
    where: { collegeId, ...(status ? { status } : {}) },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    // shortcut: first 500 only, add a cursor when a college outgrows it.
    take: 500,
    select: {
      userId: true,
      role: true,
      status: true,
      verifiedBy: true,
      verifiedAt: true,
      createdAt: true,
      user: { select: { name: true, image: true } },
    },
  });
}

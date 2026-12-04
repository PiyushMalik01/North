import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { collegeForEmail, domainCandidates } from '@/lib/colleges/domains';

type Tx = Prisma.TransactionClient;

/** Serialises every change to one person's membership (join, Google check, leave). */
export async function lockUserMembership(tx: Tx, userId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`college-member:${userId}`}))`;
}

/** Serialises role changes and removals inside one college (last-admin guard). */
export async function lockCollege(tx: Tx, collegeId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`college-admins:${collegeId}`}))`;
}

const googleProof = () => ({
  status: 'ACTIVE' as const,
  verifiedBy: 'GOOGLE_DOMAIN' as const,
  verifiedById: null,
  verifiedAt: new Date(),
});

/**
 * A Google sign-in on an approved college domain proves membership. An ACTIVE
 * membership elsewhere is left alone; a PENDING one is promoted or replaced.
 * The role is never touched, so nobody is downgraded. Safe to repeat.
 */
export async function verifyFromGoogle(userId: string, email: string, emailVerified: boolean) {
  if (!emailVerified) return null;
  const college = await collegeForEmail(email);
  if (!college) return null;

  return prisma.$transaction(async (tx) => {
    await lockUserMembership(tx, userId);
    const existing = await tx.collegeMember.findUnique({ where: { userId } });
    if (existing?.status === 'ACTIVE') return existing;
    if (existing) {
      // Only a row still PENDING, so an admin approval is never relabelled.
      await tx.collegeMember.updateMany({
        where: { userId, status: 'PENDING' },
        data: { collegeId: college.id, ...googleProof() },
      });
      return tx.collegeMember.findUnique({ where: { userId } });
    }
    return tx.collegeMember.create({ data: { userId, collegeId: college.id, ...googleProof() } });
  });
}

interface SignInMessage {
  user: { id?: string | null };
  account?: { provider: string } | null;
  profile?: { email?: string | null; email_verified?: unknown } | null;
}

/**
 * NextAuth `events.signIn`. Only Google proves an email; a credentials email is
 * unproven. Never throws, so it can never block a sign-in.
 */
export async function verifyCollegeOnSignIn({ user, account, profile }: SignInMessage): Promise<void> {
  try {
    if (account?.provider !== 'google' || !user.id || !profile?.email) return;
    await verifyFromGoogle(user.id, profile.email, profile.email_verified === true);
  } catch (err) {
    console.error('[colleges] verification on sign-in failed', err);
  }
}

/** Join an approved college: ACTIVE at once when a linked Google account proves the domain, else PENDING. */
export async function requestJoin(userId: string, collegeId: string) {
  const college = await prisma.college.findUnique({
    where: { id: collegeId },
    select: { status: true, domains: { select: { domain: true } } },
  });
  if (!college || college.status !== 'APPROVED') throw notFound('College not found');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, accounts: { where: { provider: 'google' }, select: { provider: true } } },
  });
  if (!user) throw notFound('User not found');
  // shortcut: proof uses User.email with a linked Google account, safe while no email change exists; store the Google verified email when one is added
  const candidates = user.email ? domainCandidates(user.email) : [];
  const proven =
    user.accounts.length > 0 && college.domains.some((d) => candidates.includes(d.domain));

  return prisma.$transaction(async (tx) => {
    await lockUserMembership(tx, userId);
    if (await tx.collegeMember.findUnique({ where: { userId }, select: { id: true } })) {
      throw conflict('You already belong to a college. Leave it first.');
    }
    return tx.collegeMember.create({
      data: { userId, collegeId, ...(proven ? googleProof() : { status: 'PENDING' }) },
    });
  });
}

/**
 * Leave your college, cancelling a pending teacher application there. The last
 * college admin cannot leave; North hands over first.
 */
export async function leaveCollege(userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockUserMembership(tx, userId);
    const member = await tx.collegeMember.findUnique({ where: { userId } });
    if (!member) throw notFound('You are not in a college');
    // Always held, so a teacher decision or a removal cannot interleave with leaving.
    await lockCollege(tx, member.collegeId);
    if (member.role === 'COLLEGE_ADMIN' && member.status === 'ACTIVE') {
      const others = await tx.collegeMember.count({
        where: { collegeId: member.collegeId, role: 'COLLEGE_ADMIN', status: 'ACTIVE', userId: { not: userId } },
      });
      if (others === 0) throw forbidden('You are the only college admin. Ask North to hand over first.');
    }
    await tx.teacherApplication.updateMany({
      where: { userId, collegeId: member.collegeId, status: 'PENDING' },
      data: { status: 'REJECTED', decidedAt: new Date(), decidedById: null },
    });
    const { count } = await tx.collegeMember.deleteMany({ where: { userId, collegeId: member.collegeId } });
    // Removed by an admin between the read and the lock.
    if (count === 0) throw conflict('Your membership just changed. Try again.');
  });
}

/** Your membership and any pending teacher application. */
export async function myCollege(userId: string) {
  const [member, application] = await Promise.all([
    prisma.collegeMember.findUnique({
      where: { userId },
      select: {
        role: true,
        status: true,
        verifiedBy: true,
        verifiedAt: true,
        college: { select: { id: true, name: true, slug: true, status: true } },
      },
    }),
    prisma.teacherApplication.findFirst({
      where: { userId, status: 'PENDING' },
      select: { id: true, collegeId: true, note: true, createdAt: true },
    }),
  ]);
  return { member, application };
}

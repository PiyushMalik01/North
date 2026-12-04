import type { CollegeRole, MemberStatus, Prisma } from '@prisma/client';
import { forbidden, notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

export type Db = Prisma.TransactionClient;

/** Who is asking, read from the database (never from the session claim). */
export interface Viewer {
  id: string;
  isAdmin: boolean;
  member: { collegeId: string; role: CollegeRole; status: MemberStatus } | null;
}

export interface Scoped {
  id: string;
  collegeId: string | null;
  opensAt: Date;
  closesAt: Date;
  judgedAt: Date | null;
}

export async function loadViewer(userId: string, db: Db | typeof prisma = prisma): Promise<Viewer> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, collegeMembership: { select: { collegeId: true, role: true, status: true } } },
  });
  if (!user) throw forbidden('Account not found');
  return { id: userId, isAdmin: user.role === 'ADMIN', member: user.collegeMembership };
}

/** Platform challenges are public; a college challenge is for that college's members and platform admins. */
export const canSee = (v: Viewer, c: Pick<Scoped, 'collegeId'>) =>
  c.collegeId === null || v.isAdmin || v.member?.collegeId === c.collegeId;

export const canEnter = (v: Viewer, c: Pick<Scoped, 'collegeId'>) =>
  c.collegeId === null || (v.member?.collegeId === c.collegeId && v.member.status === 'ACTIVE');

/** The poster's rights: any platform admin, or an ACTIVE college admin of the challenge's college. */
export const isPoster = (v: Viewer, c: Pick<Scoped, 'collegeId'>) =>
  v.isAdmin ||
  (c.collegeId !== null &&
    v.member?.collegeId === c.collegeId &&
    v.member.status === 'ACTIVE' &&
    v.member.role === 'COLLEGE_ADMIN');

/** The SQL filter for what a viewer may see in a list. */
export const visibleWhere = (v: Viewer): Prisma.ChallengeWhereInput =>
  v.isAdmin ? {} : { OR: [{ collegeId: null }, ...(v.member ? [{ collegeId: v.member.collegeId }] : [])] };

/** Serialize every write on one challenge (submit, vote, review, close, edit) so the clock checks cannot race. */
export async function lockChallenge(tx: Db, slug: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'challenge:' + slug}))`;
}

/** Lock, then read: the challenge as it is now, 404 when missing or invisible. */
export async function lockedVisible(tx: Db, viewer: Viewer, slug: string) {
  await lockChallenge(tx, slug);
  const c = await tx.challenge.findUnique({ where: { slug } });
  if (!c || !canSee(viewer, c)) throw notFound('Challenge not found');
  return c;
}

export async function lockedAny(tx: Db, slug: string) {
  await lockChallenge(tx, slug);
  return tx.challenge.findUniqueOrThrow({ where: { slug } });
}

/** A verified (ACTIVE) member; for a college challenge, of that college. */
export const canVote = (v: Viewer, c: Pick<Scoped, 'collegeId'>) =>
  v.member?.status === 'ACTIVE' && (c.collegeId === null || v.member.collegeId === c.collegeId);

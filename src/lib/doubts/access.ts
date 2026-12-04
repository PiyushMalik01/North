import type { CollegeRole, Prisma, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { forbidden, notFound } from '@/lib/api/errors';

export type Tx = Prisma.TransactionClient;
export interface Viewer {
  id: string;
  role: Role;
}

/** The viewer's ACTIVE membership, or a 403. Pending and absent members look the same. */
export async function activeMembership(userId: string, db: Tx = prisma) {
  const m = await db.collegeMember.findUnique({ where: { userId } });
  if (!m || m.status !== 'ACTIVE') throw forbidden('College membership required');
  return m;
}

/**
 * Load a doubt the viewer may read: an ACTIVE member of its college or a
 * platform admin. Anyone else gets the same 404 as a missing doubt.
 */
export async function readableDoubt(viewer: Viewer, doubtId: string, db: Tx = prisma) {
  const doubt = await db.doubt.findUnique({ where: { id: doubtId } });
  if (!doubt) throw notFound('Doubt not found');
  if (viewer.role !== 'ADMIN') {
    const m = await db.collegeMember.findUnique({ where: { userId: viewer.id } });
    if (m?.collegeId !== doubt.collegeId || m.status !== 'ACTIVE') throw notFound('Doubt not found');
  }
  return doubt;
}

export const CAN_ANSWER: CollegeRole[] = ['TEACHER', 'COLLEGE_ADMIN'];

/** One doubt at a time: answer, resolve, edit and delete all queue here. */
export async function lockDoubt(tx: Tx, doubtId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`doubt:${doubtId}`}))`;
}

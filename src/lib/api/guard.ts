/**
 * Server-side authentication and authorization for route handlers.
 *
 * Every mutating endpoint calls one of these. There is deliberately no
 * "fall back to a demo user" path - an unauthenticated request is a 401,
 * in every environment.
 */

import { auth } from '@/lib/auth';
import type { CollegeMember, CollegeRole, Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { forbidden, unauthorized } from '@/lib/api/errors';

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
}

function normalizeRole(value: unknown): Role {
  return value === 'ADMIN' || value === 'TEACHER' || value === 'RECRUITER' ? value : 'STUDENT';
}

/** The signed-in user, or null. Never throws. */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    role: normalizeRole((user as { role?: unknown }).role),
  };
}

/** The signed-in user, or a 401. */
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw unauthorized();
  return user;
}

/** The signed-in user, or a 401/403 if they are not an admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw forbidden('Admin access required');
  return user;
}

/**
 * The signed-in user if they are an ACTIVE member of this college with one of
 * `roles`. A platform admin always passes (`member` may then be null).
 */
export async function requireCollegeRole(
  collegeId: string,
  roles: CollegeRole[]
): Promise<{ user: SessionUser; member: CollegeMember | null }> {
  const user = await requireUser();
  const found = await prisma.collegeMember.findUnique({ where: { userId: user.id } });
  const member = found?.collegeId === collegeId ? found : null;
  if (user.role === 'ADMIN') return { user, member };
  if (!member || member.status !== 'ACTIVE' || !roles.includes(member.role)) {
    throw forbidden('College access required');
  }
  return { user, member };
}

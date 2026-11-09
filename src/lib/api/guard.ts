/**
 * Server-side authentication and authorization for route handlers.
 *
 * Every mutating endpoint calls one of these. There is deliberately no
 * "fall back to a demo user" path — an unauthenticated request is a 401,
 * in every environment.
 */

import { auth } from '@/lib/auth';
import type { Role } from '@prisma/client';
import { forbidden, unauthorized } from '@/lib/api/errors';

export interface SessionUser {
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

/** Roles allowed to approve proof for XP. */
export const REVIEWER_ROLES: readonly Role[] = ['ADMIN', 'TEACHER'];

/** The signed-in user, or a 401/403 unless they may review submissions. */
export async function requireReviewer(): Promise<SessionUser> {
  const user = await requireUser();
  if (!REVIEWER_ROLES.includes(user.role)) throw forbidden('Reviewer access required');
  return user;
}

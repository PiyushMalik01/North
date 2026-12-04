/**
 * Who may see and join a community.
 *
 * OPEN: everyone sees the posts and anyone joins.
 * PRIVATE: members see the posts; joining needs the owner's invite code.
 * COLLEGE: members see the posts; only verified (ACTIVE) members of the
 *   community's college may join, and only they find it in search.
 * An archived community leaves every list and takes no new members or posts;
 *   its owner and admins can still open it.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { CommunityVisibility, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { forbidden, notFound } from '@/lib/api/errors';

export interface CommunityGate {
  id: string;
  ownerId: string | null;
  visibility: CommunityVisibility;
  collegeId: string | null;
  inviteCode: string | null;
  archivedAt: Date | null;
}

export const GATE_SELECT = {
  id: true,
  ownerId: true,
  visibility: true,
  collegeId: true,
  inviteCode: true,
  archivedAt: true,
} as const satisfies Prisma.CommunitySelect;

/** The caller's verified college, or null. */
export async function verifiedCollegeId(userId: string): Promise<string | null> {
  const m = await prisma.collegeMember.findUnique({
    where: { userId },
    select: { collegeId: true, status: true },
  });
  return m?.status === 'ACTIVE' ? m.collegeId : null;
}

/** Communities whose posts the caller may read: open ones, and any they belong to. */
export function readableCommunity(userId: string): Prisma.CommunityWhereInput {
  return {
    archivedAt: null,
    OR: [{ visibility: 'OPEN' }, { members: { some: { userId } } }],
  };
}

/** Communities the caller may find in the rail: readable ones, plus their own college's. */
export function findableCommunity(userId: string, collegeId: string | null): Prisma.CommunityWhereInput {
  return {
    archivedAt: null,
    OR: [
      { visibility: 'OPEN' },
      { members: { some: { userId } } },
      ...(collegeId ? [{ visibility: 'COLLEGE' as const, collegeId }] : []),
    ],
  };
}

/** Posts the caller may read: live, in a readable community. */
export function readablePost(userId: string): Prisma.PostWhereInput {
  return { removedAt: null, community: readableCommunity(userId) };
}

/** A fresh invite code: 16 URL-safe characters. */
export function newInviteCode(): string {
  return randomBytes(12).toString('base64url');
}

function sameCode(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Throw unless the caller may join. Errors stay neutral: a wrong code and a
 * missing college membership read the same as "not allowed".
 */
export async function assertCanJoin(c: CommunityGate, userId: string, code?: string): Promise<void> {
  if (c.archivedAt) throw notFound('Community not found');
  if (c.visibility === 'OPEN') return;
  if (c.visibility === 'PRIVATE') {
    if (code && c.inviteCode && sameCode(code, c.inviteCode)) return;
    throw forbidden('This community is private. Ask its owner for the invite link.');
  }
  const mine = await verifiedCollegeId(userId);
  if (mine && c.collegeId && mine === c.collegeId) return;
  throw forbidden('Only verified members of this college can join.');
}

/** True when the caller may change or archive the community. */
export function canManage(c: CommunityGate, userId: string, role: string | undefined): boolean {
  return c.ownerId === userId || role === 'ADMIN';
}

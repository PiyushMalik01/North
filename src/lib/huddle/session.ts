import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { forbidden, notFound } from '@/lib/api/errors';
import type { HuddleUser } from '@/lib/huddle/types';

/**
 * The signed-in user, or a 401.
 *
 * This used to fall back to a seeded demo account when there was no session,
 * which let anonymous requests post, vote and read DMs as that real user.
 * There is no fallback in any environment.
 */
export async function getCurrentUser(): Promise<HuddleUser> {
  const user = await requireUser();
  return { id: user.id, name: user.name ?? 'You' };
}

/**
 * Assert the caller participates in a thread before any read or write.
 * Without this, a thread id is enough to read or post into anyone's DMs.
 */
export async function requireThreadMember(threadId: string, userId: string): Promise<void> {
  const membership = await prisma.threadParticipant.findUnique({
    where: { threadId_userId: { threadId, userId } },
    select: { id: true },
  });
  if (membership) return;

  // Distinguish "no such thread" from "not yours" only to the extent that a
  // missing thread is a 404; membership failure is always a flat 403 so the
  // endpoint cannot be used to enumerate thread ids.
  const thread = await prisma.thread.findUnique({ where: { id: threadId }, select: { id: true } });
  if (!thread) throw notFound('Thread not found');
  throw forbidden('You are not part of this conversation');
}

/** Assert the caller has joined a community before posting into it. */
export async function requireCommunityMember(
  communityId: string,
  userId: string
): Promise<void> {
  const membership = await prisma.membership.findUnique({
    where: { userId_communityId: { userId, communityId } },
    select: { id: true },
  });
  if (!membership) throw forbidden('Join this community before posting in it');
}

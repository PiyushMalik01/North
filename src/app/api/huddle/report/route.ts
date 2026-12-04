import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { reportSchema } from '@/lib/huddle/schemas';
import { readableCommunity } from '@/lib/huddle/access';
import { route, readJson, notFound, badRequest } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';

/**
 * Report a post, comment or chat message for moderation.
 *
 * A chat message can only be reported by someone in that conversation, and
 * never your own; reporting it shows that one message to the admins.
 *
 * The admin moderation queue used to render a hardcoded array; this is where its
 * rows actually come from. Re-reporting the same target is idempotent, enforced
 * by a partial unique index per (reporter, target).
 */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`report:${me.id}`, 20, 60_000);

  const { postId, commentId, messageId, reason, note } = reportSchema.parse(await readJson(req));

  if (postId) {
    const post = await prisma.post.findFirst({
      where: { id: postId, community: readableCommunity(me.id) },
      select: { authorId: true, removedAt: true },
    });
    if (!post) throw notFound('Post not found');
    if (post.removedAt) throw badRequest('That content has already been removed');
    if (post.authorId === me.id) throw badRequest('You cannot report your own post');
  } else if (messageId) {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      select: { senderId: true, removedAt: true, threadId: true },
    });
    if (!message) throw notFound('Message not found');
    await requireThreadMember(message.threadId, me.id);
    if (message.removedAt) throw badRequest('That message has already been removed');
    if (message.senderId === me.id) throw badRequest('You cannot report your own message');
  } else {
    const comment = await prisma.comment.findFirst({
      where: { id: commentId!, post: { community: readableCommunity(me.id) } },
      select: { authorId: true, removedAt: true },
    });
    if (!comment) throw notFound('Comment not found');
    if (comment.removedAt) throw badRequest('That content has already been removed');
    if (comment.authorId === me.id) throw badRequest('You cannot report your own comment');
  }

  await prisma.report.createMany({
    data: [
      {
        reporterId: me.id,
        reason,
        ...(note ? { note } : {}),
        ...(postId ? { postId } : messageId ? { messageId } : { commentId: commentId! }),
      },
    ],
    // A second report from the same person on the same target is a no-op.
    skipDuplicates: true,
  });

  return NextResponse.json({ ok: true }, { status: 201 });
});

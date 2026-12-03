import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { reportSchema } from '@/lib/huddle/schemas';
import { route, readJson, notFound, badRequest } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';

/**
 * Report a post or comment for moderation.
 *
 * The admin moderation queue used to render a hardcoded array; this is where its
 * rows actually come from. Re-reporting the same target is idempotent, enforced
 * by a partial unique index per (reporter, target).
 */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`report:${me.id}`, 20, 60_000);

  const { postId, commentId, reason, note } = reportSchema.parse(await readJson(req));

  if (postId) {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true, removedAt: true },
    });
    if (!post) throw notFound('Post not found');
    if (post.removedAt) throw badRequest('That content has already been removed');
    if (post.authorId === me.id) throw badRequest('You cannot report your own post');
  } else {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId! },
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
        ...(postId ? { postId } : { commentId: commentId! }),
      },
    ],
    // A second report from the same person on the same target is a no-op.
    skipDuplicates: true,
  });

  return NextResponse.json({ ok: true }, { status: 201 });
});

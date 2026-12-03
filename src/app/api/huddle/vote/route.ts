import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { voteSchema } from '@/lib/huddle/schemas';
import { route, readJson, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { enforce } from '@/lib/api/rate-limit';

/**
 * Cast, change, or clear a vote.
 *
 * The whole read-modify-write runs inside one transaction. Reading the previous
 * vote outside it let two concurrent requests both see "no vote", both compute
 * a +1 delta, and inflate the cached score past the number of vote rows.
 * The author's social points move by the same delta in that transaction.
 */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`vote:${me.id}`, 120, 60_000);

  const { postId, commentId, value } = voteSchema.parse(await readJson(req));

  if (postId) {
    const post = await prisma.post.findFirst({
      where: { id: postId, removedAt: null },
      select: { id: true, authorId: true },
    });
    if (!post) throw notFound('Post not found');

    const score = await prisma.$transaction(async (tx) => {
      // One voter's votes queue here, so parallel first votes cannot all read "no vote".
      await lockUser(tx, me.id);
      const existing = await tx.postVote.findUnique({
        where: { userId_postId: { userId: me.id, postId } },
        select: { value: true },
      });
      const delta = value - (existing?.value ?? 0);

      if (value === 0) {
        if (existing) {
          await tx.postVote.delete({ where: { userId_postId: { userId: me.id, postId } } });
        }
      } else {
        await tx.postVote.upsert({
          where: { userId_postId: { userId: me.id, postId } },
          create: { userId: me.id, postId, value },
          update: { value },
        });
      }

      if (delta !== 0 && post.authorId !== me.id) {
        await tx.user.update({ where: { id: post.authorId }, data: { socialPoints: { increment: delta } } });
      }

      if (delta === 0) {
        const row = await tx.post.findUniqueOrThrow({
          where: { id: postId },
          select: { score: true },
        });
        return row.score;
      }
      const updated = await tx.post.update({
        where: { id: postId },
        data: { score: { increment: delta } },
        select: { score: true },
      });
      return updated.score;
    });

    return NextResponse.json({ score, myVote: value });
  }

  const target = commentId!;
  const comment = await prisma.comment.findFirst({
    where: { id: target, removedAt: null },
    select: { id: true, authorId: true },
  });
  if (!comment) throw notFound('Comment not found');

  const score = await prisma.$transaction(async (tx) => {
    await lockUser(tx, me.id);
    const existing = await tx.commentVote.findUnique({
      where: { userId_commentId: { userId: me.id, commentId: target } },
      select: { value: true },
    });
    const delta = value - (existing?.value ?? 0);

    if (value === 0) {
      if (existing) {
        await tx.commentVote.delete({
          where: { userId_commentId: { userId: me.id, commentId: target } },
        });
      }
    } else {
      await tx.commentVote.upsert({
        where: { userId_commentId: { userId: me.id, commentId: target } },
        create: { userId: me.id, commentId: target, value },
        update: { value },
      });
    }

    if (delta !== 0 && comment.authorId !== me.id) {
      await tx.user.update({ where: { id: comment.authorId }, data: { socialPoints: { increment: delta } } });
    }

    if (delta === 0) {
      const row = await tx.comment.findUniqueOrThrow({
        where: { id: target },
        select: { score: true },
      });
      return row.score;
    }
    const updated = await tx.comment.update({
      where: { id: target },
      data: { score: { increment: delta } },
      select: { score: true },
    });
    return updated.score;
  });

  return NextResponse.json({ score, myVote: value });
});

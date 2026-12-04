import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { voteSchema } from '@/lib/huddle/schemas';
import { readablePost } from '@/lib/huddle/access';
import { claimVotePoints } from '@/lib/huddle/votePoints';
import { route, readJson, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { enforce } from '@/lib/api/rate-limit';

type Tx = Prisma.TransactionClient;

/** The vote store for one kind of target. Posts and comments share every rule. */
interface VoteStore {
  read(tx: Tx): Promise<{ value: number; points: number } | null>;
  remove(tx: Tx): Promise<unknown>;
  save(tx: Tx, value: number, points: number): Promise<unknown>;
  bumpScore(tx: Tx, delta: number): Promise<number>;
  score(tx: Tx): Promise<number>;
}

/**
 * Apply one vote. The score moves by the change in the vote. The author's
 * social points move by what the vote gives after the daily cap, minus what
 * the previous vote gave, and that number is stored on the vote row.
 * Everything happens in one transaction, queued per voter.
 */
async function applyVote(voterId: string, authorId: string, value: number, store: VoteStore): Promise<number> {
  return prisma.$transaction(async (tx) => {
    // One voter's votes queue here, so parallel first votes cannot all read "no vote".
    await lockUser(tx, voterId);
    const existing = await store.read(tx);
    const oldValue = existing?.value ?? 0;
    if (value === oldValue) return store.score(tx);

    const self = authorId === voterId;
    const newPoints = self ? 0 : await claimVotePoints(tx, authorId, value);
    const pointsChange = newPoints - (existing?.points ?? 0);

    if (value === 0) await store.remove(tx);
    else await store.save(tx, value, newPoints);

    if (pointsChange !== 0) {
      await tx.user.update({ where: { id: authorId }, data: { socialPoints: { increment: pointsChange } } });
    }
    return store.bumpScore(tx, value - oldValue);
  });
}

/**
 * Cast, change, or clear a vote.
 *
 * The whole read-modify-write runs inside one transaction. Reading the previous
 * vote outside it let two concurrent requests both see "no vote", both compute
 * a +1 delta, and inflate the cached score past the number of vote rows.
 */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`vote:${me.id}`, 120, 60_000);

  const { postId, commentId, value } = voteSchema.parse(await readJson(req));

  if (postId) {
    const post = await prisma.post.findFirst({
      where: { id: postId, ...readablePost(me.id) },
      select: { id: true, authorId: true },
    });
    if (!post) throw notFound('Post not found');
    const key = { userId_postId: { userId: me.id, postId } };
    const score = await applyVote(me.id, post.authorId, value, {
      read: (tx) => tx.postVote.findUnique({ where: key, select: { value: true, points: true } }),
      remove: (tx) => tx.postVote.delete({ where: key }),
      save: (tx, v, points) =>
        tx.postVote.upsert({ where: key, create: { userId: me.id, postId, value: v, points }, update: { value: v, points } }),
      bumpScore: async (tx, delta) =>
        (await tx.post.update({ where: { id: postId }, data: { score: { increment: delta } }, select: { score: true } })).score,
      score: async (tx) => (await tx.post.findUniqueOrThrow({ where: { id: postId }, select: { score: true } })).score,
    });
    return NextResponse.json({ score, myVote: value });
  }

  const target = commentId!;
  const comment = await prisma.comment.findFirst({
    where: { id: target, removedAt: null, post: readablePost(me.id) },
    select: { id: true, authorId: true },
  });
  if (!comment) throw notFound('Comment not found');
  const key = { userId_commentId: { userId: me.id, commentId: target } };
  const score = await applyVote(me.id, comment.authorId, value, {
    read: (tx) => tx.commentVote.findUnique({ where: key, select: { value: true, points: true } }),
    remove: (tx) => tx.commentVote.delete({ where: key }),
    save: (tx, v, points) =>
      tx.commentVote.upsert({
        where: key,
        create: { userId: me.id, commentId: target, value: v, points },
        update: { value: v, points },
      }),
    bumpScore: async (tx, delta) =>
      (await tx.comment.update({ where: { id: target }, data: { score: { increment: delta } }, select: { score: true } })).score,
    score: async (tx) => (await tx.comment.findUniqueOrThrow({ where: { id: target }, select: { score: true } })).score,
  });
  return NextResponse.json({ score, myVote: value });
});

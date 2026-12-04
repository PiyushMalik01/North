import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readablePost } from '@/lib/huddle/access';
import { getCurrentUser } from '@/lib/huddle/session';
import { awardSchema } from '@/lib/huddle/schemas';
import { AWARD_POINTS, AWARDS_PER_DAY } from '@/lib/huddle/points';
import { awardsGivenToday } from '@/lib/huddle/awards';
import { lockUser } from '@/lib/progress/service';
import { route, readJson, notFound, forbidden, conflict, tooMany } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';

/** Give one award to a post or comment. The receiver gains AWARD_POINTS in the same transaction. */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`award:${me.id}`, 20, 60_000);

  const { postId, commentId, kind } = awardSchema.parse(await readJson(req));

  const target = postId
    ? await prisma.post.findFirst({ where: { id: postId, ...readablePost(me.id) }, select: { authorId: true } })
    : await prisma.comment.findFirst({ where: { id: commentId, removedAt: null, post: readablePost(me.id) }, select: { authorId: true } });
  if (!target) throw notFound('Nothing to award here');
  if (target.authorId === me.id) throw forbidden('You cannot award your own content');

  const left = await prisma.$transaction(async (tx) => {
    // One giver's awards queue here, so two requests cannot both pass the daily cap.
    await lockUser(tx, me.id);
    const where = postId ? { postId } : { commentId };
    if (await tx.award.findFirst({ where: { giverId: me.id, ...where }, select: { id: true } })) {
      throw conflict('You already gave an award here');
    }
    const given = await awardsGivenToday(tx, me.id);
    if (given >= AWARDS_PER_DAY) {
      throw tooMany(`You have given ${AWARDS_PER_DAY} awards today. You get more at midnight IST.`);
    }
    await tx.award.create({ data: { giverId: me.id, receiverId: target.authorId, kind, ...where } });
    await tx.user.update({ where: { id: target.authorId }, data: { socialPoints: { increment: AWARD_POINTS } } });
    return AWARDS_PER_DAY - given - 1;
  });

  return NextResponse.json({ kind, awardsLeftToday: left }, { status: 201 });
});

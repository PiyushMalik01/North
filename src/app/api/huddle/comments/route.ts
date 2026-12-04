import { NextResponse, after } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireCommunityMember } from '@/lib/huddle/session';
import { createCommentSchema } from '@/lib/huddle/schemas';
import { firstPass } from '@/lib/huddle/moderation';
import { route, readJson, notFound, badRequest } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { MAX_REPLY_DEPTH } from '@/lib/huddle/depth';
import type { CommentDTO } from '@/lib/huddle/types';

export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`comment:${me.id}`, 30, 60_000);

  const { postId, parentId, body } = createCommentSchema.parse(await readJson(req));

  const post = await prisma.post.findFirst({
    where: { id: postId, removedAt: null, community: { archivedAt: null } },
    select: { id: true, communityId: true },
  });
  if (!post) throw notFound('Post not found');
  await requireCommunityMember(post.communityId, me.id);

  if (parentId) {
    // A reply must live under the same post, or the comment tree silently
    // gains a node that its own post never renders.
    const parent = await prisma.comment.findUnique({
      where: { id: parentId },
      select: { postId: true, removedAt: true, parentId: true },
    });
    if (!parent) throw notFound('Parent comment not found');
    if (parent.postId !== postId) throw badRequest('Parent comment belongs to a different post');
    if (parent.removedAt) throw badRequest('Cannot reply to removed content');

    // Count the parent's level by walking up; the cap keeps this to a few reads.
    let level = 1;
    for (let up = parent.parentId; up && level < MAX_REPLY_DEPTH; level++) {
      const next = await prisma.comment.findUnique({ where: { id: up }, select: { parentId: true } });
      up = next?.parentId ?? null;
    }
    if (level >= MAX_REPLY_DEPTH) throw badRequest(`Replies go ${MAX_REPLY_DEPTH} levels deep at most`);
  }

  const c = await prisma.comment.create({
    data: {
      postId,
      authorId: me.id,
      ...(parentId ? { parentId } : {}),
      body,
    },
    include: { author: { select: { id: true, name: true, socialPoints: true } } },
  });

  const dto: CommentDTO = {
    id: c.id,
    body: c.body,
    score: 0,
    myVote: 0,
    createdAt: c.createdAt.toISOString(),
    author: { id: c.author.id, name: c.author.name ?? 'anon', points: c.author.socialPoints },
    parentId: c.parentId,
    replies: [],
    awards: [],
    myAward: null,
  };
  after(() => firstPass({ commentId: c.id }));
  return NextResponse.json(dto, { status: 201 });
});

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { route, notFound } from '@/lib/api/errors';
import { loadAwards } from '@/lib/huddle/awards';
import type { CommentDTO, PostDTO } from '@/lib/huddle/types';

/** Hard cap so one very large thread cannot pull an unbounded row set. */
const MAX_COMMENTS = 500;

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;

  const post = await prisma.post.findFirst({
    where: { id, removedAt: null },
    include: {
      author: { select: { id: true, name: true, socialPoints: true } },
      community: { select: { slug: true, name: true } },
      _count: { select: { comments: { where: { removedAt: null } } } },
      votes: { where: { userId: me.id }, select: { value: true } },
    },
  });
  if (!post) throw notFound('Post not found');

  const comments = await prisma.comment.findMany({
    where: { postId: id, removedAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: MAX_COMMENTS,
    include: {
      author: { select: { id: true, name: true, socialPoints: true } },
      votes: { where: { userId: me.id }, select: { value: true } },
    },
  });
  const awardOf = await loadAwards(me.id, { postIds: [id], commentIds: comments.map((c) => c.id) });

  // Flat → nested tree.
  const map = new Map<string, CommentDTO>();
  const roots: CommentDTO[] = [];
  for (const c of comments) {
    map.set(c.id, {
      id: c.id,
      body: c.body,
      score: c.score,
      myVote: c.votes[0]?.value ?? 0,
      createdAt: c.createdAt.toISOString(),
      author: { id: c.author.id, name: c.author.name ?? 'anon', points: c.author.socialPoints },
      parentId: c.parentId,
      replies: [],
      ...awardOf(c.id),
    });
  }
  for (const c of comments) {
    const dto = map.get(c.id)!;
    // A reply whose parent was removed (or fell outside the cap) is promoted to
    // a root rather than silently dropped.
    if (c.parentId && map.has(c.parentId)) map.get(c.parentId)!.replies.push(dto);
    else roots.push(dto);
  }

  const postDTO: PostDTO = {
    id: post.id,
    title: post.title,
    body: post.body,
    score: post.score,
    myVote: post.votes[0]?.value ?? 0,
    createdAt: post.createdAt.toISOString(),
    author: { id: post.author.id, name: post.author.name ?? 'anon', points: post.author.socialPoints },
    community: { slug: post.community.slug, name: post.community.name },
    commentCount: post._count.comments,
    ...awardOf(post.id),
  };

  return NextResponse.json({ post: postDTO, comments: roots });
});

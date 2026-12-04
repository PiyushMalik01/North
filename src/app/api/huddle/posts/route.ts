import { NextResponse, after } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireCommunityMember } from '@/lib/huddle/session';
import { readableCommunity, readablePost } from '@/lib/huddle/access';
import {
  createPostSchema,
  decodeCursor,
  encodeCursor,
  olderThan,
} from '@/lib/huddle/schemas';
import { firstPass } from '@/lib/huddle/moderation';
import { route, readJson, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { loadAwards } from '@/lib/huddle/awards';
import type { PostDTO, Page } from '@/lib/huddle/types';

const PAGE = 15;

export const GET = route(async (req: Request) => {
  const me = await getCurrentUser();
  const url = new URL(req.url);
  const slug = url.searchParams.get('community');
  const cursor = decodeCursor(url.searchParams.get('cursor'));

  const rows = await prisma.post.findMany({
    where: {
      ...readablePost(me.id),
      ...(slug ? { community: { AND: [readableCommunity(me.id), { slug }] } } : {}),
      ...olderThan(cursor),
    },
    // Tie-break on id so rows sharing a timestamp are never skipped.
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    include: {
      author: { select: { id: true, name: true, socialPoints: true } },
      community: { select: { slug: true, name: true } },
      _count: { select: { comments: true } },
      votes: { where: { userId: me.id }, select: { value: true } },
    },
  });

  const hasMore = rows.length > PAGE;
  const slice = hasMore ? rows.slice(0, PAGE) : rows;
  const awardOf = await loadAwards(me.id, { postIds: slice.map((p) => p.id) });
  const items: PostDTO[] = slice.map((p) => ({
    id: p.id,
    title: p.title,
    body: p.body,
    score: p.score,
    myVote: p.votes[0]?.value ?? 0,
    createdAt: p.createdAt.toISOString(),
    author: { id: p.author.id, name: p.author.name ?? 'anon', points: p.author.socialPoints },
    community: { slug: p.community.slug, name: p.community.name },
    commentCount: p._count.comments,
    ...awardOf(p.id),
  }));

  const last = slice[slice.length - 1];
  const page: Page<PostDTO> = {
    items,
    nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
  };
  return NextResponse.json(page);
});

export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`post:${me.id}`, 10, 60_000);

  const { communitySlug, title, body } = createPostSchema.parse(await readJson(req));

  const community = await prisma.community.findFirst({
    where: { slug: communitySlug, archivedAt: null },
    select: { id: true, slug: true, name: true },
  });
  if (!community) throw notFound('Community not found');
  await requireCommunityMember(community.id, me.id);

  const p = await prisma.post.create({
    data: { communityId: community.id, authorId: me.id, title, body },
    include: { author: { select: { id: true, name: true, socialPoints: true } } },
  });

  const dto: PostDTO = {
    id: p.id,
    title: p.title,
    body: p.body,
    score: 0,
    myVote: 0,
    createdAt: p.createdAt.toISOString(),
    author: { id: p.author.id, name: p.author.name ?? 'anon', points: p.author.socialPoints },
    community: { slug: community.slug, name: community.name },
    commentCount: 0,
    awards: [],
    myAward: null,
  };
  after(() => firstPass({ postId: p.id }));
  return NextResponse.json(dto, { status: 201 });
});

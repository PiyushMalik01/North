import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { membershipSchema } from '@/lib/huddle/schemas';
import { route, readJson, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import type { CommunityDTO } from '@/lib/huddle/types';

async function listCommunities(userId: string): Promise<CommunityDTO[]> {
  const rows = await prisma.community.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      _count: { select: { members: true, posts: { where: { removedAt: null } } } },
      members: { where: { userId }, select: { id: true } },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    memberCount: c._count.members,
    postCount: c._count.posts,
    joined: c.members.length > 0,
  }));
}

export const GET = route(async () => {
  const me = await getCurrentUser();
  return NextResponse.json(await listCommunities(me.id));
});

/** Join a community. `joined` was computed but there was no way to become one. */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`join:${me.id}`, 30, 60_000);

  const { communitySlug } = membershipSchema.parse(await readJson(req));
  const community = await prisma.community.findUnique({
    where: { slug: communitySlug },
    select: { id: true },
  });
  if (!community) throw notFound('Community not found');

  await prisma.membership.upsert({
    where: { userId_communityId: { userId: me.id, communityId: community.id } },
    create: { userId: me.id, communityId: community.id },
    update: {},
  });

  return NextResponse.json(await listCommunities(me.id));
});

/** Leave a community. Posts and comments already written stay. */
export const DELETE = route(async (req: Request) => {
  const me = await getCurrentUser();
  const { communitySlug } = membershipSchema.parse(await readJson(req));

  const community = await prisma.community.findUnique({
    where: { slug: communitySlug },
    select: { id: true },
  });
  if (!community) throw notFound('Community not found');

  await prisma.membership.deleteMany({
    where: { userId: me.id, communityId: community.id },
  });

  return NextResponse.json(await listCommunities(me.id));
});

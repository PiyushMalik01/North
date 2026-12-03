import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { listCommunities } from '@/lib/huddle/communities';
import { route, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';

type Ctx = { params: Promise<{ slug: string }> };

async function findCommunity(ctx: Ctx) {
  const { slug } = await ctx.params;
  const community = await prisma.community.findUnique({ where: { slug }, select: { id: true } });
  if (!community) throw notFound('Community not found');
  return community;
}

/** Join a community. */
export const POST = route(async (_req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  await enforce(`join:${me.id}`, 30, 60_000);
  const community = await findCommunity(ctx);

  await prisma.membership.upsert({
    where: { userId_communityId: { userId: me.id, communityId: community.id } },
    create: { userId: me.id, communityId: community.id },
    update: {},
  });

  return NextResponse.json(await listCommunities(me.id));
});

/** Leave a community. Posts and comments already written stay. */
export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  const community = await findCommunity(ctx);

  await prisma.membership.deleteMany({
    where: { userId: me.id, communityId: community.id },
  });

  return NextResponse.json(await listCommunities(me.id));
});

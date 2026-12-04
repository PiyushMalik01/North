import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { route, notFound, badRequest } from '@/lib/api/errors';
import { GATE_SELECT, assertCanJoin } from '@/lib/huddle/access';
import { joinSchema } from '@/lib/huddle/schemas';
import { enforce } from '@/lib/api/rate-limit';

type Ctx = { params: Promise<{ slug: string }> };

async function findCommunity(ctx: Ctx) {
  const { slug } = await ctx.params;
  const community = await prisma.community.findUnique({ where: { slug }, select: GATE_SELECT });
  if (!community) throw notFound('Community not found');
  return community;
}

/**
 * Join a community. A private one needs its invite code in the body
 * (`{ code }`); a college one needs a verified membership of that college.
 */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  await enforce(`join:${me.id}`, 30, 60_000);
  const community = await findCommunity(ctx);
  const text = await req.text();
  let raw: unknown = {};
  if (text) {
    try {
      raw = JSON.parse(text);
    } catch {
      throw badRequest('Invalid JSON');
    }
  }
  const { code } = joinSchema.parse(raw);
  await assertCanJoin(community, me.id, code);

  await prisma.membership.upsert({
    where: { userId_communityId: { userId: me.id, communityId: community.id } },
    create: { userId: me.id, communityId: community.id },
    update: {},
  });

  return new Response(null, { status: 204 });
});

/** Leave a community. Posts and comments already written stay. */
export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  const community = await findCommunity(ctx);

  await prisma.membership.deleteMany({
    where: { userId: me.id, communityId: community.id },
  });

  return new Response(null, { status: 204 });
});

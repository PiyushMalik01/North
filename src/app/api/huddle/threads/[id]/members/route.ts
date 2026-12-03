import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { route, readJson, badRequest, conflict } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { hubMembersAddSchema, hubMemberRemoveSchema } from '@/lib/huddle/schemas';
import { assertCanChatWith } from '@/lib/huddle/blocks';
import { HUB_MAX_MEMBERS, requireHubOwner } from '@/lib/huddle/hubs';

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await requireHubOwner(prisma, id, me.id);
  const { userIds } = hubMembersAddSchema.parse(await readJson(req));
  await enforce(`hub-members:${me.id}`, 20, 60_000);

  const added = await prisma.$transaction(async (tx) => {
    // One lock per thread (the leave route takes the same one), so racing adds cannot pass the cap together.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`thread:${id}`}))`;
    await requireHubOwner(tx, id, me.id);
    const current = await tx.threadParticipant.findMany({
      where: { threadId: id },
      select: { userId: true },
    });
    const have = new Set(current.map((p) => p.userId));
    const fresh = userIds.filter((u) => !have.has(u));
    if (fresh.length === 0) return 0;
    if (have.size + fresh.length > HUB_MAX_MEMBERS) {
      throw conflict(`A hub holds at most ${HUB_MAX_MEMBERS} people`);
    }
    await assertCanChatWith(me.id, fresh, tx);
    await tx.threadParticipant.createMany({ data: fresh.map((userId) => ({ threadId: id, userId })) });
    return fresh.length;
  });

  return NextResponse.json({ added });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await requireHubOwner(prisma, id, me.id);
  const { userId } = hubMemberRemoveSchema.parse(await readJson(req));
  if (userId === me.id) throw badRequest('Use leave to go yourself');
  await prisma.threadParticipant.deleteMany({ where: { threadId: id, userId } });
  return NextResponse.json({ ok: true });
});

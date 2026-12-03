import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { blockSchema } from '@/lib/huddle/schemas';
import { refused } from '@/lib/huddle/blocks';
import { lockPair, pairOf } from '@/lib/friends/service';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import type { HuddleUser } from '@/lib/huddle/types';

export const GET = route(async () => {
  const me = await getCurrentUser();
  await enforce(`block:${me.id}`, 30, 60_000);
  const rows = await prisma.userBlock.findMany({
    where: { blockerId: me.id },
    include: { blocked: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  const data: HuddleUser[] = rows.map((r) => ({ id: r.blocked.id, name: r.blocked.name ?? 'anon' }));
  return NextResponse.json(data);
});

export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`block:${me.id}`, 30, 60_000);
  const { userId } = blockSchema.parse(await readJson(req));
  if (userId === me.id) throw refused();
  if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) throw refused();

  // A block ends any friendship (and its duo) in the same step; unblocking restores nothing.
  // The pair lock orders this against a friend request, so none can slip in beside the block.
  await prisma.$transaction(async (tx) => {
    await lockPair(tx, me.id, userId);
    await tx.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId: me.id, blockedId: userId } },
      create: { blockerId: me.id, blockedId: userId },
      update: {},
    });
    await tx.friendship.deleteMany({ where: pairOf(me.id, userId) });
  });
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`block:${me.id}`, 30, 60_000);
  const { userId } = blockSchema.parse(await readJson(req));
  await prisma.userBlock.deleteMany({ where: { blockerId: me.id, blockedId: userId } });
  return NextResponse.json({ ok: true });
});

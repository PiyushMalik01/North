import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';

export const POST = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);

  await prisma.$transaction(async (tx) => {
    // Serialise leavers so two last members cannot both see the other still there.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`thread:${id}`}))`;
    await tx.threadParticipant.deleteMany({ where: { threadId: id, userId: me.id } });

    const next = await tx.threadParticipant.findFirst({
      where: { threadId: id },
      orderBy: [{ joinedAt: 'asc' }, { id: 'asc' }],
      select: { userId: true },
    });
    if (!next) {
      await tx.thread.deleteMany({ where: { id } });
    } else {
      await tx.thread.updateMany({
        where: { id, ownerId: me.id },
        data: { ownerId: next.userId },
      });
    }
  });

  return NextResponse.json({ ok: true });
});

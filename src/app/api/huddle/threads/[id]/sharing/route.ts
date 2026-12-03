import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { route, readJson } from '@/lib/api/errors';
import { hubSharingSchema } from '@/lib/huddle/schemas';
import { requireGroup } from '@/lib/huddle/hubs';

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await requireGroup(id);
  const { share } = hubSharingSchema.parse(await readJson(req));
  await prisma.threadParticipant.updateMany({
    where: { threadId: id, userId: me.id },
    data: { sharesProgress: share },
  });
  return NextResponse.json({ share });
});

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { readSchema } from '@/lib/huddle/schemas';
import { route, readJson, badRequest } from '@/lib/api/errors';

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);

  const { messageId } = readSchema.parse(await readJson(req));

  // The marker has to point at a message in *this* thread, otherwise the unread
  // computation compares against an id it will never see again and the thread
  // stays permanently unread.
  const message = await prisma.message.findFirst({
    where: { id: messageId, threadId: id },
    select: { id: true },
  });
  if (!message) throw badRequest('That message is not in this conversation');

  await prisma.threadParticipant.update({
    where: { threadId_userId: { threadId: id, userId: me.id } },
    data: { lastReadMessageId: messageId },
  });

  return NextResponse.json({ ok: true });
});

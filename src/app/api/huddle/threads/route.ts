import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { route, readJson, badRequest } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { startThreadSchema } from '@/lib/huddle/schemas';
import { assertCanChatWith, pairOther } from '@/lib/huddle/blocks';
import { toThreadDTO, threadInclude } from '@/lib/huddle/threads';
import type { ThreadDTO } from '@/lib/huddle/types';

export const GET = route(async () => {
  const me = await getCurrentUser();

  const blocked = await prisma.userBlock.findMany({
    where: { blockerId: me.id },
    select: { blockedId: true },
  });
  const blockedIds = blocked.map((b) => b.blockedId);

  // shortcut: the 100 most recent chats, no paging, move to a cursor when someone has more.
  const threads = await prisma.thread.findMany({
    where: { participants: { some: { userId: me.id } } },
    include: threadInclude,
    orderBy: { lastMessageAt: 'desc' },
    take: 100,
  });

  // A two-person thread (a DM, or a group down to two) with someone the caller blocked drops out.
  // shortcut: filtered after the 100-row cut, so a blocked pair can leave the page short; fix with a cursor.
  const data: ThreadDTO[] = threads
    .filter((t) => {
      const other = pairOther(t.participants, me.id);
      return !other || !blockedIds.includes(other);
    })
    .map((t) => toThreadDTO(t, me.id));
  return NextResponse.json(data);
});

export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  const { userIds, name, group, share } = startThreadSchema.parse(await readJson(req));
  if (userIds.includes(me.id)) throw badRequest('Pick someone other than yourself');
  const isGroup = !!group || userIds.length > 1;
  const { thread, created } = await prisma.$transaction(async (tx) => {
    if (!isGroup) {
      // One lock per pair, so two simultaneous requests cannot both create a chat.
      const pair = [me.id, userIds[0]].sort().join(':');
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`dm:${pair}`}))`;
      // Checked under the lock, so a block committed a moment ago still stops the chat.
      await assertCanChatWith(me.id, userIds, tx);
      const existing = await tx.thread.findFirst({
        where: {
          type: 'DM',
          AND: [
            { participants: { some: { userId: me.id } } },
            { participants: { some: { userId: userIds[0] } } },
          ],
        },
        include: threadInclude,
      });
      if (existing) return { thread: existing, created: false };
    } else {
      await assertCanChatWith(me.id, userIds, tx);
    }
    // Reopening a chat is free; only a new thread spends the hourly budget.
    await enforce(`chat-new:${me.id}`, 10, 3_600_000);
    const made = await tx.thread.create({
      data: {
        type: isGroup ? 'GROUP' : 'DM',
        name: isGroup ? name : null,
        ownerId: isGroup ? me.id : null,
        participants: {
          // Sharing is the creator's explicit choice; everyone else decides for themselves.
          create: [me.id, ...userIds].map((userId) => ({
            userId,
            ...(isGroup && share && userId === me.id ? { sharesProgress: true } : {}),
          })),
        },
      },
      include: threadInclude,
    });
    return { thread: made, created: true };
  });

  const dto: ThreadDTO = toThreadDTO(thread, me.id);
  return NextResponse.json(dto, { status: created ? 201 : 200 });
});

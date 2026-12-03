import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';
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
    where: {
      participants: { some: { userId: me.id } },
      // A direct chat with someone the caller blocked drops out of the list.
      NOT: { type: 'DM', participants: { some: { userId: { in: blockedIds } } } },
    },
    include: threadInclude,
    orderBy: { lastMessageAt: 'desc' },
    take: 100,
  });

  const data: ThreadDTO[] = threads.map((t) => toThreadDTO(t, me.id));
  return NextResponse.json(data);
});

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import {
  sendMessageSchema,
  decodeCursor,
  encodeCursor,
  olderThan,
} from '@/lib/huddle/schemas';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import type { MessageDTO, Page } from '@/lib/huddle/types';

const PAGE = 30;

export const GET = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  // Without this, any thread id was enough to read anyone's DMs.
  await requireThreadMember(id, me.id);

  const cursor = decodeCursor(new URL(req.url).searchParams.get('cursor'));

  const rows = await prisma.message.findMany({
    where: { threadId: id, ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    include: { sender: { select: { id: true, name: true } } },
  });

  const hasMore = rows.length > PAGE;
  const slice = hasMore ? rows.slice(0, PAGE) : rows;
  const last = slice[slice.length - 1];

  // Return ascending for display (oldest → newest).
  const items: MessageDTO[] = slice
    .slice()
    .reverse()
    .map((m) => ({
      id: m.id,
      body: m.body,
      senderId: m.senderId,
      senderName: m.sender.name ?? 'anon',
      createdAt: m.createdAt.toISOString(),
      clientId: m.clientId,
    }));

  const page: Page<MessageDTO> = {
    items,
    nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
  };
  return NextResponse.json(page);
});

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await enforce(`msg:${me.id}`, 60, 60_000);

  const { body, clientId } = sendMessageSchema.parse(await readJson(req));

  // Send, bump the thread, and advance the sender's read marker atomically -
  // a partial write left the thread list showing a stale preview.
  const msg = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { threadId: id, senderId: me.id, body, clientId },
      include: { sender: { select: { id: true, name: true } } },
    });
    await tx.thread.update({ where: { id }, data: { lastMessageAt: created.createdAt } });
    await tx.threadParticipant.update({
      where: { threadId_userId: { threadId: id, userId: me.id } },
      data: { lastReadMessageId: created.id },
    });
    return created;
  });

  const dto: MessageDTO = {
    id: msg.id,
    body: msg.body,
    senderId: msg.senderId,
    senderName: msg.sender.name ?? 'anon',
    createdAt: msg.createdAt.toISOString(),
    clientId: msg.clientId,
  };
  return NextResponse.json(dto, { status: 201 });
});

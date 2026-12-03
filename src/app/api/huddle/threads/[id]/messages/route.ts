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
import { blockedBetween, pairOther, refused } from '@/lib/huddle/blocks';
import { enforce } from '@/lib/api/rate-limit';
import type { MessageDTO, Page } from '@/lib/huddle/types';

const PAGE = 30;

function toDTO(m: {
  id: string;
  body: string;
  senderId: string;
  createdAt: Date;
  clientId: string | null;
  sender: { name: string | null };
}): MessageDTO {
  return {
    id: m.id,
    body: m.body,
    senderId: m.senderId,
    senderName: m.sender.name ?? 'anon',
    createdAt: m.createdAt.toISOString(),
    clientId: m.clientId,
  };
}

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

  const include = { sender: { select: { id: true, name: true } } };
  // A repeated clientId from the same sender is a retry: answer with the stored message.
  const findStored = () =>
    clientId
      ? prisma.message.findFirst({ where: { threadId: id, senderId: me.id, clientId }, include })
      : null;
  const stored = await findStored();
  if (stored) return NextResponse.json(toDTO(stored), { status: 200 });

  // Send, bump the thread, and advance the sender's read marker atomically -
  // a partial write left the thread list showing a stale preview.
  let msg;
  try {
    msg = await prisma.$transaction(async (tx) => {
      // Blocks close any thread with exactly two people (a DM, or a group down to two);
      // a larger group carries on without the pair.
      // Checked inside the write so a block committed a moment ago still counts.
      const thread = await tx.thread.findUnique({
        where: { id },
        select: { participants: { select: { userId: true } } },
      });
      const other = thread ? pairOther(thread.participants, me.id) : null;
      if (other && (await blockedBetween(me.id, other, tx))) {
        throw refused();
      }
      const created = await tx.message.create({
        data: { threadId: id, senderId: me.id, body, clientId },
        include,
      });
      await tx.thread.update({ where: { id }, data: { lastMessageAt: created.createdAt } });
      await tx.threadParticipant.update({
        where: { threadId_userId: { threadId: id, userId: me.id } },
        data: { lastReadMessageId: created.id },
      });
      return created;
    });
  } catch (err) {
    // A simultaneous retry lost the race on the unique index: return the winner.
    const raced = (err as { code?: string }).code === 'P2002' ? await findStored() : null;
    if (!raced) throw err;
    return NextResponse.json(toDTO(raced), { status: 200 });
  }

  return NextResponse.json(toDTO(msg), { status: 201 });
});

import type { Prisma } from '@prisma/client';
import type { ThreadDTO } from '@/lib/huddle/types';

export const threadInclude = {
  participants: { include: { user: { select: { id: true, name: true } } } },
  messages: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 1 },
} satisfies Prisma.ThreadInclude;

type ThreadRow = Prisma.ThreadGetPayload<{ include: typeof threadInclude }>;

export function toThreadDTO(t: ThreadRow, meId: string): ThreadDTO {
  const mine = t.participants.find((p) => p.userId === meId);
  const others = t.participants
    .filter((p) => p.userId !== meId)
    .map((p) => ({ id: p.user.id, name: p.user.name ?? 'anon' }));
  const last = t.messages[0];
  return {
    id: t.id,
    type: t.type,
    title: t.type === 'GROUP' ? (t.name ?? 'group') : (others[0]?.name ?? 'chat'),
    lastMessageAt: t.lastMessageAt.toISOString(),
    preview: last ? (last.removedAt ? 'Message removed' : last.body) : null,
    unread: !!last && last.senderId !== meId && mine?.lastReadMessageId !== last.id,
    participants: others,
    owned: t.type === 'GROUP' && t.ownerId === meId,
    otherUserId: t.type === 'DM' ? (others[0]?.id ?? null) : null,
  };
}

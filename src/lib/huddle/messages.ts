/** One chat message as the client sees it. */
import type { MessageDTO } from '@/lib/huddle/types';

export function toMessageDTO(m: {
  id: string;
  body: string;
  senderId: string;
  createdAt: Date;
  clientId: string | null;
  removedAt?: Date | null;
  sender: { name: string | null };
}): MessageDTO {
  return {
    id: m.id,
    // A removed message keeps its row for the record; nobody in the chat sees the text.
    body: m.removedAt ? '' : m.body,
    ...(m.removedAt ? { removed: true } : {}),
    senderId: m.senderId,
    senderName: m.sender.name ?? 'anon',
    createdAt: m.createdAt.toISOString(),
    clientId: m.clientId,
  };
}

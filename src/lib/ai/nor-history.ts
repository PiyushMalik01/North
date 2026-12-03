import type { NorMode } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { ChatTurn } from '@/lib/ai/openai-client';

/** Stored per learner; older rows are deleted after every reply. */
export const KEEP_MESSAGES = 100;
/** Turns the model sees, before the character budget trims further. */
export const MODEL_TURNS = 20;

const NEWEST_FIRST = [{ createdAt: 'desc' }, { id: 'desc' }] as const;

export async function readHistory(userId: string) {
  const rows = await prisma.norMessage.findMany({
    where: { userId },
    orderBy: [...NEWEST_FIRST],
    take: KEEP_MESSAGES,
    select: { id: true, role: true, content: true, createdAt: true },
  });
  return rows.reverse().map((r) => ({
    id: r.id,
    role: r.role === 'USER' ? ('user' as const) : ('assistant' as const),
    content: r.content,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** The last turns that fit the budget, oldest first. `reserved` is what the new message already uses. */
export async function turnsForModel(userId: string, reserved: number, budget: number): Promise<ChatTurn[]> {
  const rows = await prisma.norMessage.findMany({
    where: { userId },
    orderBy: [...NEWEST_FIRST],
    take: MODEL_TURNS,
    select: { role: true, content: true },
  });
  const kept: ChatTurn[] = [];
  let used = reserved;
  for (const r of rows) {
    used += r.content.length;
    if (used > budget) break;
    kept.unshift({ role: r.role === 'USER' ? 'user' : 'assistant', content: r.content });
  }
  // A reply with no question before it confuses the model; start on a user turn.
  while (kept[0]?.role === 'assistant') kept.shift();
  return kept;
}

/** Delete everything past the newest 100. Runs on every write, so a turn that never gets a reply cannot grow the table. */
async function trim(tx: Pick<typeof prisma, 'norMessage'>, userId: string): Promise<void> {
  const extra = await tx.norMessage.findMany({
    where: { userId },
    orderBy: [...NEWEST_FIRST],
    skip: KEEP_MESSAGES,
    select: { id: true },
  });
  if (extra.length) await tx.norMessage.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
}

export async function storeUserTurn(userId: string, content: string, mode: NorMode): Promise<string> {
  const row = await prisma.norMessage.create({
    data: { userId, role: 'USER', content, mode },
    select: { id: true },
  });
  await trim(prisma, userId);
  return row.id;
}

export async function dropTurn(userId: string, id: string): Promise<void> {
  await prisma.norMessage.deleteMany({ where: { id, userId } });
}

/**
 * Store the reply, then keep only the newest 100. The reply is dropped when its
 * question is gone (the learner cleared the history mid-stream), so a reset is
 * never followed by an orphaned answer. Two parallel requests may leave 101
 * for a moment; the next reply trims it.
 */
export async function storeReplyAndTrim(
  userId: string,
  questionId: string,
  content: string,
  mode: NorMode
): Promise<void> {
  if (!content.trim()) return;
  await prisma.$transaction(async (tx) => {
    if ((await tx.norMessage.count({ where: { id: questionId, userId } })) === 0) return;
    await tx.norMessage.create({ data: { userId, role: 'ASSISTANT', content, mode } });
    await trim(tx, userId);
  });
}

export async function clearHistory(userId: string): Promise<void> {
  await prisma.norMessage.deleteMany({ where: { userId } });
}

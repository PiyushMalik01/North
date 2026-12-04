import { z } from 'zod';
import { HttpError, conflict, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { isAIConnected } from '@/lib/ai/openai-client';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { AI_PASS_CONFIDENCE, AI_PASS_SCORE } from '@/lib/lessons/practice';
import { STITCH_TYPED_OFF } from '@/lib/play/stitch-messages';
import { stitchItem, type StitchStored } from '@/lib/play/cards-nor';
import { prisma } from '@/lib/prisma';

/** Typed corrections an AI marks: per learner per hour. */
export const STITCH_TYPED_PER_HOUR = 10;

const typed = z.object({ stitch: z.string().trim().min(40).max(600) }).strict();

/**
 * A typed correction to a Stitch Nor card, marked against the item's rubric with the
 * same pass mark as Say it straight. Null when `raw` is not a typed answer or the card
 * cannot take one now (the caller then runs the normal path). The mark happens before
 * any transaction, and the verdict is stored with the answer so a client never sends one.
 */
export async function markTyped(userId: string, id: string, raw: unknown): Promise<StitchStored | null> {
  if (typeof raw !== 'object' || raw === null || !('stitch' in raw)) return null;
  const p = await prisma.playPrompt.findFirst({
    where: { id, userId },
    select: { kind: true, ref: true, answeredAt: true, issuedAt: true },
  });
  if (!p) throw notFound('Card not found');
  if (p.kind !== 'STITCH' || p.answeredAt || !p.issuedAt) return null;
  const { stitch } = typed.parse(raw);
  if (!(await isAIConnected())) throw conflict(STITCH_TYPED_OFF);
  await enforce(`play-stitch:${userId}`, STITCH_TYPED_PER_HOUR, 3_600_000);
  const item = stitchItem(p.ref);
  const verdict = await scoreReasoning({
    prompt: `A study buddy said: "${item.take}" Correct that, in your own words.`,
    rubric: item.rubric,
    answer: stitch,
  });
  if (!verdict) throw new HttpError(503, 'Marking is not available right now. Pick a reply.');
  return {
    stitch,
    passed: verdict.scorePercent >= AI_PASS_SCORE && verdict.confidence >= AI_PASS_CONFIDENCE,
    feedback: verdict.feedback,
  };
}

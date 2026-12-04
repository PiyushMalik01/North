import { z } from 'zod';

/** One practice question, as the model writes it and as an admin may edit it. */
export const draftItem = z
  .strictObject({
    prompt: z.string().trim().min(10).max(1500),
    options: z.array(z.string().trim().min(1).max(300)).length(4),
    answerIndex: z.number().int().min(0).max(3),
    explanation: z.string().trim().min(1).max(800),
  })
  .refine((q) => new Set(q.options.map(norm)).size === 4, 'Options must be distinct');

export type DraftItem = z.infer<typeof draftItem>;

/** Letters and digits only, lowercased: the form two prompts are compared in. */
export function norm(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

export const generateBody = z.strictObject({
  paperId: z.string().min(1).max(64),
  questionIds: z.array(z.string().min(1).max(64)).min(1).max(5).optional(),
  perQuestion: z.number().int().min(1).max(3).default(1),
});

export const listQuery = z.strictObject({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING'),
  paperId: z.string().min(1).max(64).optional(),
  cursor: z.string().min(1).max(120).optional(),
});

export const decisionBody = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('approve'), edit: draftItem.optional() }),
  z.strictObject({ action: z.literal('reject') }),
]);
export type Decision = z.infer<typeof decisionBody>;

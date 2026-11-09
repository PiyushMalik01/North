import { z } from 'zod';

/** Proof a student submits. The amount of XP is never part of the request. */
export const submitInput = z
  .object({
    category: z.enum(['QUEST', 'PROJECT', 'OPEN_SOURCE', 'GSSOC', 'HACKATHON']),
    questId: z.string().trim().min(1).max(64).optional(),
    title: z.string().trim().min(3).max(140),
    url: z.url({ protocol: /^https$/, message: 'Use a public https link' }).max(2000),
    description: z
      .string()
      .trim()
      .min(20, 'Tell the reviewer what you did in at least a sentence or two')
      .max(1500),
  })
  .refine((v) => v.category !== 'QUEST' || !!v.questId, {
    message: 'Pick the quest this proof is for',
    path: ['questId'],
  });

export const decisionInput = z
  .object({
    decision: z.enum(['approve', 'reject']),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.decision === 'approve' || (v.note?.length ?? 0) >= 5, {
    message: 'Say why it was rejected, so the student can fix it',
    path: ['note'],
  });

export const queueQuery = z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING');

export type SubmitInput = z.infer<typeof submitInput>;
export type DecisionInput = z.infer<typeof decisionInput>;

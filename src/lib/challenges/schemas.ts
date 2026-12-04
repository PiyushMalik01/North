import { z } from 'zod';

const link = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((v) => {
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, 'Must be an http or https link');

const text = (max: number) => z.string().trim().min(1).max(max);
const date = z.coerce.date();

export const challengeInputSchema = z.object({
  title: text(120),
  brief: text(5000),
  sponsor: text(120).optional(),
  prize: text(200).optional(),
  collegeSlug: text(100).optional(),
  opensAt: date.optional(),
  closesAt: date,
});
export type ChallengeInput = z.infer<typeof challengeInputSchema>;

export const challengePatchSchema = z
  .object({
    title: text(120),
    brief: text(5000),
    sponsor: text(120).nullable(),
    prize: text(200).nullable(),
    opensAt: date,
    closesAt: date,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change');
export type ChallengePatch = z.infer<typeof challengePatchSchema>;

export const submissionInputSchema = z
  .object({ repoUrl: link.optional(), demoUrl: link.optional(), note: text(1000).optional() })
  .refine((v) => v.repoUrl || v.demoUrl, 'Add a repository or demo link');
export type SubmissionInput = z.infer<typeof submissionInputSchema>;

export const reviewSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED']),
  winner: z.boolean().optional(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const listQuerySchema = z.object({
  state: z.enum(['open', 'judging', 'closed']).optional(),
  cursor: z.string().max(64).optional(),
});

export const proofsQuerySchema = z.object({ userId: z.string().min(1).max(64).optional() });

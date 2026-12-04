import { z } from 'zod';
import { LANGUAGE_IDS } from '@/lib/grader/languages';
import { MAX_SOURCE } from '@/lib/grader/submission';

const REASONING_MIN = 200;
const REASONING_MAX = 4000;

export const summaryQuery = z.object({ skill: z.string().min(1).max(64) });

export const startBody = z.object({ skill: z.string().min(1).max(64) }).strict();

const questionBody = z
  .object({
    kind: z.enum(['QUIZ', 'RAPID_FIRE', 'REASONING']),
    // `save` stores a timed attempt's choices without grading them.
    action: z.enum(['open', 'save', 'submit']),
    answers: z
      .union([z.array(z.number().int().min(0).max(1000).nullable()).max(100), z.string()])
      .optional(),
  })
  .strict()
  .superRefine((body, ctx) => {
    if (body.action === 'open') {
      if (body.answers !== undefined) {
        ctx.addIssue({ code: 'custom', path: ['answers'], message: 'Not allowed when opening' });
      }
      return;
    }
    if (body.action === 'save' && body.kind === 'REASONING') {
      ctx.addIssue({ code: 'custom', path: ['action'], message: 'Only chosen options are saved' });
      return;
    }
    if (body.kind === 'REASONING') {
      const length = typeof body.answers === 'string' ? body.answers.trim().length : 0;
      if (length < REASONING_MIN || length > REASONING_MAX) {
        ctx.addIssue({
          code: 'custom',
          path: ['answers'],
          message: `Write between ${REASONING_MIN} and ${REASONING_MAX} characters`,
        });
      }
    } else if (!Array.isArray(body.answers)) {
      ctx.addIssue({
        code: 'custom',
        path: ['answers'],
        message: 'Expected a list of chosen options',
      });
    }
  });

const code = { language: z.enum(LANGUAGE_IDS), source: z.string().max(MAX_SOURCE) };

/** A coding section is opened, tried against the sample tests, then submitted once. */
const codingBody = z.discriminatedUnion('action', [
  z.object({ kind: z.literal('CODING'), action: z.literal('open') }).strict(),
  z.object({ kind: z.literal('CODING'), action: z.literal('run'), ...code }).strict(),
  z.object({ kind: z.literal('CODING'), action: z.literal('submit'), ...code }).strict(),
]);

export const sectionBody = z.union([questionBody, codingBody]);

/** Start or resume a mock: a skill's mock OA, or a subject's mock exam. Exactly one. */
export const mockStartBody = z.union([
  z.object({ skillId: z.string().min(1).max(64) }).strict(),
  z.object({ treeSlug: z.string().min(1).max(64) }).strict(),
]);

/** Start the boss of one branch; the branch is a slug from the boss list. */
export const bossStartBody = z.object({ branch: z.string().min(1).max(64) }).strict();

export const sprintStartBody = z.object({ treeSlug: z.string().min(1).max(64) }).strict();
export const sprintQuery = z.object({ tree: z.string().min(1).max(64) });

export const mockListQuery = z.object({ tree: z.string().min(1).max(64).optional() });

export type QuestionSectionBody = z.infer<typeof questionBody>;
export type CodingSectionBody = z.infer<typeof codingBody>;
export type SectionBody = z.infer<typeof sectionBody>;

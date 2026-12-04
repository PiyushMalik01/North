import { z } from 'zod';

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MAX_ANSWER = 5000;
export const MAX_QUESTIONS = 100;
export const MAX_PAPER_SLUG = 80;


export const paperListQuery = z.object({ tree: z.string().regex(SLUG).max(80) });

const answerValue = z.union([z.number().int().nullable(), z.string().max(MAX_ANSWER)]);
const answers = z
  .record(z.string().min(1).max(64), answerValue)
  .refine((a) => Object.keys(a).length <= MAX_QUESTIONS, 'Too many answers');

export const attemptBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), answers }).strict(),
  z.object({ action: z.literal('submit'), answers: answers.optional() }).strict(),
  z
    .object({
      action: z.literal('mark'),
      marks: z.record(z.string().min(1).max(64), z.number().int().min(0).max(100)),
    })
    .strict(),
]);

const paperFields = {
  title: z.string().trim().min(1).max(200),
  source: z.enum(['NORTH_PRACTICE', 'COLLEGE_EXAM']),
  year: z.number().int().min(1950).max(2100).nullable().optional(),
  term: z.string().trim().min(1).max(100).nullable().optional(),
  sourceUrl: z
    .string()
    .max(500)
    .refine((u) => {
      try {
        return new URL(u).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'Must be an https:// URL')
    .nullable()
    .optional(),
  minutes: z.number().int().min(1).max(600),
};

const sourceRule = (p: { source: string; year?: number | null }, ctx: z.RefinementCtx) => {
  if (p.source === 'NORTH_PRACTICE' && p.year != null)
    ctx.addIssue({ code: 'custom', path: ['year'], message: 'A practice paper has no exam year' });
};

export const paperCreateBody = z
  .object({
    // 'attempt' and 'attempts' are path segments beside the paper slug, in the app and the API.
    slug: z.string().regex(SLUG).max(80).refine((s) => s !== 'attempt' && s !== 'attempts', 'This slug is reserved'),
    treeSlug: z.string().regex(SLUG).max(80),
    ...paperFields,
  })
  .strict()
  .superRefine(sourceRule);

const questionBase = {
  id: z.string().min(1).max(64).optional(),
  skillId: z.string().min(1).max(64).nullable().optional(),
  prompt: z.string().trim().min(1).max(5000),
  marks: z.number().int().min(1).max(100),
};
const questionBody = z
  .discriminatedUnion('kind', [
    z
      .object({
        ...questionBase,
        kind: z.literal('CHOICE'),
        options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
        answerIndex: z.number().int().min(0),
        explanation: z.string().max(5000).nullable().optional(),
      })
      .strict(),
    z
      .object({
        ...questionBase,
        kind: z.literal('WRITTEN'),
        explanation: z.string().trim().min(1).max(8000),
        rubric: z.array(z.string().trim().min(1).max(500)).min(1).max(8),
      })
      .strict(),
  ])
  .superRefine((q, ctx) => {
    if (q.kind !== 'CHOICE') return;
    if (new Set(q.options).size !== q.options.length)
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Options must be distinct' });
    if (q.answerIndex >= q.options.length)
      ctx.addIssue({ code: 'custom', path: ['answerIndex'], message: 'Outside the options' });
  });

export const paperUpdateBody = z
  .object({
    ...paperFields,
    published: z.boolean(),
    questions: z.array(questionBody).max(MAX_QUESTIONS),
  })
  .strict()
  .superRefine(sourceRule)
  .superRefine((p, ctx) => {
    if (p.published && p.questions.length === 0)
      ctx.addIssue({ code: 'custom', path: ['published'], message: 'A paper with no questions cannot be published' });
  });

export type PaperCreateInput = z.infer<typeof paperCreateBody>;
export type PaperUpdateInput = z.infer<typeof paperUpdateBody>;
export type AttemptBody = z.infer<typeof attemptBody>;
export type AnswerMap = z.infer<typeof answers>;

import { z } from 'zod';

export const REASONING_MIN = 200;
export const REASONING_MAX = 4000;

export const summaryQuery = z.object({ skill: z.string().min(1).max(64) });

export const startBody = z.object({ skill: z.string().min(1).max(64) }).strict();

export const sectionBody = z
  .object({
    kind: z.enum(['QUIZ', 'RAPID_FIRE', 'REASONING']),
    action: z.enum(['open', 'submit']),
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

export type SectionBody = z.infer<typeof sectionBody>;

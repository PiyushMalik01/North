import { z } from 'zod';

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

/** POST /api/doubts */
export const askSchema = z.object({
  title: text(3, 140),
  body: text(10, 4000),
  nodeId: z.string().min(1).max(64).optional(),
});

/** POST/PATCH answer */
export const answerSchema = z.object({ body: text(2, 4000) });

/** GET /api/doubts query */
export const listQuery = z.object({
  filter: z.enum(['open', 'resolved', 'mine']).optional(),
  nodeId: z.string().min(1).max(64).optional(),
  cursor: z.string().max(200).optional(),
});

export type AskInput = z.infer<typeof askSchema>;
export type ListQuery = z.infer<typeof listQuery>;

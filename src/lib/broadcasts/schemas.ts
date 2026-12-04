import { z } from 'zod';

const DAY = 24 * 60 * 60 * 1000;
const text = (min: number, max: number) => z.string().trim().min(min).max(max);

/** POST body. `remindAt` must be in the future and within 60 days. */
export const broadcastSchema = z.object({
  kind: z.enum(['ANNOUNCEMENT', 'RESEARCH_HELP']),
  title: text(3, 140),
  body: text(10, 2000),
  remindAt: z.coerce
    .date()
    .refine(
      (d) => d.getTime() > Date.now() && d.getTime() <= Date.now() + 60 * DAY,
      'Pick a time in the next 60 days'
    )
    .optional(),
});

export const listQuery = z.object({ cursor: z.string().max(200).optional() });

export type BroadcastInput = z.infer<typeof broadcastSchema>;

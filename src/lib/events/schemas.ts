import { z } from 'zod';

const KINDS = ['HACKATHON', 'CONTEST', 'WORKSHOP', 'MEETUP'] as const;

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, 'Must be an http or https URL');

const when = z.iso.datetime({ offset: true }).transform((s) => new Date(s));

const fields = {
  kind: z.enum(KINDS),
  title: z.string().trim().min(3).max(120),
  host: z.string().trim().min(2).max(120),
  blurb: z.string().trim().min(10).max(1000),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  startsAt: when,
  endsAt: when.nullable().optional(),
  location: z.string().trim().min(1).max(200).nullable().optional(),
  url: httpUrl.nullable().optional(),
  capacity: z.number().int().min(1).max(100_000).nullable().optional(),
  prize: z.string().trim().min(1).max(200).nullable().optional(),
  featured: z.boolean().optional(),
};

/** `collegeSlug` is needed by a platform admin; a college admin hosts for their own college. */
export const createEventSchema = z.discriminatedUnion('audience', [
  z.object({ ...fields, audience: z.literal('PUBLIC') }),
  z.object({ ...fields, audience: z.literal('COLLEGE'), collegeSlug: z.string().trim().min(1).max(80).optional() }),
  z.object({ ...fields, audience: z.literal('COMMUNITY'), communitySlug: z.string().trim().min(1).max(80) }),
]);
export type CreateEventInput = z.infer<typeof createEventSchema>;

/** The audience and host are fixed once an event exists. */
export const updateEventSchema = z
  .object({ ...fields, tags: fields.tags.unwrap() })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change');
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const listQuerySchema = z.object({
  kind: z.enum(KINDS).optional(),
  scope: z.enum(['upcoming', 'past']).default('upcoming'),
  cursor: z.string().max(200).optional(),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

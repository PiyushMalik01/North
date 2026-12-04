import { z } from 'zod';

const id = z.string().min(1).max(64);

export const memberStatusQuery = z.enum(['PENDING', 'ACTIVE']).optional();

/** PATCH /api/colleges/[slug]/members */
export const memberActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approve'), userId: id }),
  z.object({ action: z.literal('remove'), userId: id }),
  z.object({
    action: z.literal('setRole'),
    userId: id,
    role: z.enum(['STUDENT', 'TEACHER', 'COLLEGE_ADMIN', 'CLUB_OWNER']),
  }),
]);

/** POST /api/teachers/applications */
export const applySchema = z.object({
  collegeId: id.optional(),
  note: z.string().trim().min(1).max(1000),
});

export const applicationsQuery = z.object({ collegeId: id.optional() });

/** PATCH /api/teachers/applications/[id] */
export const decideSchema = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) });

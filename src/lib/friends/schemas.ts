import { z } from 'zod';

/** The person a friend action is about: the POST body and the path parameter share it. */
export const friendTargetSchema = z.object({ userId: z.string().min(1).max(64) });

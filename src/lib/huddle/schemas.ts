import { z } from 'zod';

/** cuid()s are what every id in this schema is. Bound the length so a giant
 *  string can never reach the query planner. */
const id = z.string().min(1).max(64);

export const createPostSchema = z.object({
  communitySlug: z.string().min(1).max(64),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
});

export const createCommentSchema = z.object({
  postId: id,
  parentId: id.nullish(),
  body: z.string().trim().min(1).max(2000),
});

export const voteSchema = z
  .object({
    postId: id.optional(),
    commentId: id.optional(),
    value: z.number().int().min(-1).max(1),
  })
  .refine((v) => !!v.postId !== !!v.commentId, {
    message: 'Provide exactly one of postId or commentId',
  });

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  clientId: z.string().max(64).optional(),
});

export const readSchema = z.object({ messageId: id });

export const membershipSchema = z.object({
  communitySlug: z.string().min(1).max(64),
});

export const reportSchema = z
  .object({
    postId: id.optional(),
    commentId: id.optional(),
    reason: z.enum(['SPAM', 'HARASSMENT', 'HATE', 'SELF_PROMO', 'OFF_TOPIC', 'OTHER']),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => !!v.postId !== !!v.commentId, {
    message: 'Provide exactly one of postId or commentId',
  });

/**
 * Keyset cursor: `<iso timestamp>_<id>`.
 * `createdAt` alone is not unique, so rows sharing a timestamp were silently
 * skipped across page boundaries. The id breaks the tie.
 */
export interface Cursor {
  createdAt: Date;
  id: string;
}

export function encodeCursor(createdAt: Date, id: string): string {
  return `${createdAt.toISOString()}_${id}`;
}

export function decodeCursor(raw: string | null): Cursor | null {
  if (!raw) return null;
  const sep = raw.indexOf('_');
  if (sep <= 0) return null;
  const createdAt = new Date(raw.slice(0, sep));
  const id = raw.slice(sep + 1);
  if (Number.isNaN(createdAt.getTime()) || !id || id.length > 64) return null;
  return { createdAt, id };
}

/** `WHERE (createdAt, id) < (cursor.createdAt, cursor.id)` for a DESC feed. */
export function olderThan(cursor: Cursor | null) {
  if (!cursor) return {};
  return {
    OR: [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ],
  };
}

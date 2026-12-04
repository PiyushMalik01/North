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
  clientId: z.string().min(1).max(64).optional(),
});

export const readSchema = z.object({ messageId: id });

export const visibilitySchema = z.enum(['OPEN', 'PRIVATE', 'COLLEGE']);

export const createCommunitySchema = z.object({
  name: z.string().trim().min(3).max(50),
  description: z.string().trim().min(1).max(300),
  forCollege: z.boolean().optional(),
  visibility: visibilitySchema.optional(),
});

/** The owner's or an admin's edit. Every field is optional; send only what changes. */
export const updateCommunitySchema = z
  .strictObject({
    name: z.string().trim().min(3).max(50).optional(),
    description: z.string().trim().min(1).max(300).optional(),
    visibility: visibilitySchema.optional(),
    /** Make a new invite code for a private community; the old link stops working. */
    rotateCode: z.literal(true).optional(),
    /** Admins only: bring an archived community back. */
    restore: z.literal(true).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change');

export const joinSchema = z.strictObject({
  code: z.string().trim().regex(/^[A-Za-z0-9_-]{12,32}$/).optional(),
});

export const communitySearchSchema = z.object({
  q: z.string().trim().max(50).optional(),
});

/** Lower case letters and digits joined by hyphens; never empty. */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'community';
}

/** Two names with the same key differ only by case or spacing. */
export function nameKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '');
}

/** Escapes LIKE wildcards so a search term matches literally. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export const reportSchema = z
  .object({
    postId: id.optional(),
    commentId: id.optional(),
    messageId: id.optional(),
    reason: z.enum(['SPAM', 'HARASSMENT', 'HATE', 'SELF_PROMO', 'OFF_TOPIC', 'OTHER']),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => [v.postId, v.commentId, v.messageId].filter(Boolean).length === 1, {
    message: 'Provide exactly one of postId, commentId or messageId',
  });

export const awardSchema = z
  .object({
    postId: id.optional(),
    commentId: id.optional(),
    kind: z.enum(['HELPFUL', 'CLEAR', 'KIND']),
  })
  .refine((v) => !!v.postId !== !!v.commentId, {
    message: 'Provide exactly one of postId or commentId',
  });

/**
 * Keyset cursor: `<iso timestamp>_<id>`.
 * `createdAt` alone is not unique, so rows sharing a timestamp were silently
 * skipped across page boundaries. The id breaks the tie.
 */
interface Cursor {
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

// --- Chats and blocks ---

export const userSearchSchema = z.object({ q: z.string().trim().min(3).max(50) });

export const startThreadSchema = z
  .object({
    userIds: z
      .array(id)
      .min(1)
      .max(11)
      .refine((ids) => new Set(ids).size === ids.length, { message: 'Pick each person once' }),
    name: z.string().trim().min(1).max(60).optional(),
    /** Make a group even for one other person (a hub of two). */
    group: z.boolean().optional(),
    /** Group only: the creator shares their week with the hub from the start. */
    share: z.boolean().optional(),
  })
  // One person is a direct chat unless `group` is set, so a name only belongs to a group.
  .refine((v) => (v.group || v.userIds.length > 1 ? !!v.name : !v.name), {
    message: 'A group needs a name',
    path: ['name'],
  });

export const blockSchema = z.object({ userId: id });

// --- Hubs ---

export const hubMembersAddSchema = z.object({
  userIds: z
    .array(id)
    .min(1)
    .max(11)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Pick each person once' }),
});

export const hubMemberRemoveSchema = z.object({ userId: id });

export const hubSharingSchema = z.object({ share: z.boolean() });

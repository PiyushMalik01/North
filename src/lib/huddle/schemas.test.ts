import { describe, expect, it } from 'vitest';
import {
  decodeCursor,
  encodeCursor,
  olderThan,
  voteSchema,
  reportSchema,
  createCommentSchema,
  createCommunitySchema,
  communitySearchSchema,
  slugify,
  nameKey,
  escapeLike,
  userSearchSchema,
  startThreadSchema,
  blockSchema,
  sendMessageSchema,
  awardSchema,
} from './schemas';

describe('keyset cursor', () => {
  it('round-trips a timestamp and id', () => {
    const at = new Date('2026-08-22T10:11:12.345Z');
    const cursor = decodeCursor(encodeCursor(at, 'ckpost123'));
    expect(cursor?.createdAt.toISOString()).toBe(at.toISOString());
    expect(cursor?.id).toBe('ckpost123');
  });

  it('returns null for missing or malformed cursors', () => {
    expect(decodeCursor(null)).toBeNull();
    expect(decodeCursor('')).toBeNull();
    expect(decodeCursor('no-separator')).toBeNull();
    expect(decodeCursor('not-a-date_abc')).toBeNull();
    expect(decodeCursor('_leading-separator')).toBeNull();
  });

  it('rejects an oversized id rather than passing it to the query planner', () => {
    const at = new Date('2026-08-22T10:11:12.345Z');
    expect(decodeCursor(encodeCursor(at, 'x'.repeat(200)))).toBeNull();
  });

  it('produces no filter without a cursor', () => {
    expect(olderThan(null)).toEqual({});
  });

  it('breaks timestamp ties on id, so rows are not skipped across pages', () => {
    const at = new Date('2026-08-22T10:11:12.345Z');
    const where = olderThan({ createdAt: at, id: 'b' }) as {
      OR: [{ createdAt: { lt: Date } }, { createdAt: Date; id: { lt: string } }];
    };
    expect(where.OR).toHaveLength(2);
    expect(where.OR[0].createdAt.lt).toEqual(at);
    expect(where.OR[1].createdAt).toEqual(at);
    expect(where.OR[1].id.lt).toBe('b');
  });
});

describe('voteSchema', () => {
  it('accepts exactly one target', () => {
    expect(voteSchema.safeParse({ postId: 'p1', value: 1 }).success).toBe(true);
    expect(voteSchema.safeParse({ commentId: 'c1', value: -1 }).success).toBe(true);
  });

  it('rejects both targets, which would double count', () => {
    expect(voteSchema.safeParse({ postId: 'p1', commentId: 'c1', value: 1 }).success).toBe(false);
  });

  it('rejects no target at all', () => {
    expect(voteSchema.safeParse({ value: 1 }).success).toBe(false);
  });

  it('rejects a value outside -1..1, which would corrupt the cached score', () => {
    expect(voteSchema.safeParse({ postId: 'p1', value: 5 }).success).toBe(false);
    expect(voteSchema.safeParse({ postId: 'p1', value: 1.5 }).success).toBe(false);
  });

  it('accepts 0 as "clear my vote"', () => {
    expect(voteSchema.safeParse({ postId: 'p1', value: 0 }).success).toBe(true);
  });
});

describe('reportSchema', () => {
  it('requires exactly one target and a known reason', () => {
    expect(reportSchema.safeParse({ postId: 'p1', reason: 'SPAM' }).success).toBe(true);
    expect(reportSchema.safeParse({ postId: 'p1', reason: 'NONSENSE' }).success).toBe(false);
    expect(reportSchema.safeParse({ reason: 'SPAM' }).success).toBe(false);
  });
});

describe('createCommentSchema', () => {
  it('trims and requires a body', () => {
    expect(createCommentSchema.safeParse({ postId: 'p1', body: '   ' }).success).toBe(false);
    const parsed = createCommentSchema.parse({ postId: 'p1', body: '  hi  ' });
    expect(parsed.body).toBe('hi');
  });

  it('caps the body length', () => {
    expect(
      createCommentSchema.safeParse({ postId: 'p1', body: 'x'.repeat(2001) }).success
    ).toBe(false);
  });
});

describe('escapeLike', () => {
  it('escapes backslash, percent and underscore', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });
});

describe('slugify and nameKey', () => {
  it('makes a hyphenated lower case slug', () => {
    expect(slugify('  Web Dev & C++ !! ')).toBe('web-dev-c');
    expect(slugify('Data 101')).toBe('data-101');
  });

  it('never returns an empty slug', () => {
    expect(slugify('!!!')).toBe('community');
  });

  it('ignores case and spacing in a name key', () => {
    expect(nameKey('Web  Dev')).toBe(nameKey('webdev'));
    expect(nameKey('Web Dev')).not.toBe(nameKey('Web-Dev'));
  });
});

describe('community schemas', () => {
  it('trims and bounds name and description', () => {
    const ok = createCommunitySchema.parse({ name: '  Rust  ', description: ' Borrowck ' });
    expect(ok).toEqual({ name: 'Rust', description: 'Borrowck' });
    expect(createCommunitySchema.safeParse({ name: 'ab', description: 'x' }).success).toBe(false);
    expect(createCommunitySchema.safeParse({ name: 'a'.repeat(51), description: 'x' }).success).toBe(false);
    expect(createCommunitySchema.safeParse({ name: 'Rust', description: '   ' }).success).toBe(false);
    expect(createCommunitySchema.safeParse({ name: 'Rust', description: 'x'.repeat(301) }).success).toBe(false);
  });

  it('only takes a boolean forCollege', () => {
    expect(createCommunitySchema.safeParse({ name: 'Rust', description: 'x', forCollege: 'yes' }).success).toBe(false);
  });

  it('trims and bounds the search term', () => {
    expect(communitySearchSchema.parse({ q: '  go ' }).q).toBe('go');
    expect(communitySearchSchema.safeParse({ q: 'a'.repeat(51) }).success).toBe(false);
  });
});

describe('chat schemas', () => {
  it('trims and bounds a people search', () => {
    expect(userSearchSchema.parse({ q: '  abc ' }).q).toBe('abc');
    expect(userSearchSchema.safeParse({ q: ' ab ' }).success).toBe(false);
    expect(userSearchSchema.safeParse({ q: 'x'.repeat(51) }).success).toBe(false);
  });

  it('starts a direct chat from one id and a group only with a name', () => {
    expect(startThreadSchema.safeParse({ userIds: ['a'] }).success).toBe(true);
    expect(startThreadSchema.safeParse({ userIds: ['a', 'b'] }).success).toBe(false);
    expect(startThreadSchema.safeParse({ userIds: ['a'], name: ' ' }).success).toBe(false);
    expect(startThreadSchema.safeParse({ userIds: ['a'], name: 'Crew' }).success).toBe(false);
    expect(startThreadSchema.safeParse({ userIds: ['a', 'b'], name: 'Crew' }).success).toBe(true);
  });

  it('makes a group of two only when asked and named', () => {
    expect(startThreadSchema.safeParse({ userIds: ['a'], group: true, name: 'Crew' }).success).toBe(true);
    expect(startThreadSchema.safeParse({ userIds: ['a'], group: true }).success).toBe(false);
  });

  it('rejects empty, repeated and oversized id lists', () => {
    expect(startThreadSchema.safeParse({ userIds: [] }).success).toBe(false);
    expect(startThreadSchema.safeParse({ userIds: ['a', 'a'], name: 'x' }).success).toBe(false);
    const twelve = Array.from({ length: 12 }, (_, i) => `u${i}`);
    expect(startThreadSchema.safeParse({ userIds: twelve, name: 'x' }).success).toBe(false);
  });

  it('rejects an empty clientId', () => {
    expect(sendMessageSchema.safeParse({ body: 'hi', clientId: '' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ body: 'hi', clientId: 'c1' }).success).toBe(true);
  });

  it('needs a user id to block', () => {
    expect(blockSchema.safeParse({}).success).toBe(false);
    expect(blockSchema.safeParse({ userId: 'u1' }).success).toBe(true);
  });
});

describe('awardSchema', () => {
  it('needs exactly one target and a known kind', () => {
    expect(awardSchema.safeParse({ postId: 'p', kind: 'KIND' }).success).toBe(true);
    expect(awardSchema.safeParse({ commentId: 'c', kind: 'CLEAR' }).success).toBe(true);
    expect(awardSchema.safeParse({ kind: 'KIND' }).success).toBe(false);
    expect(awardSchema.safeParse({ postId: 'p', commentId: 'c', kind: 'KIND' }).success).toBe(false);
    expect(awardSchema.safeParse({ postId: 'p', kind: 'BEST' }).success).toBe(false);
  });
});

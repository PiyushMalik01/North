import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { playDayStart } from '@/lib/play/rules';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { POST as postComment } from './comments/route';
import { POST as postVote } from './vote/route';
import { POST as postAward } from './award/route';
import { GET as getFeed } from './posts/route';
import { GET as getPost } from './posts/[id]/route';
import { GET as getMe } from './me/route';

// `after()` needs a request scope; the moderation first pass has its own tests.
vi.mock('next/server', async (orig) => ({
  ...(await orig<typeof import('next/server')>()),
  after: () => {},
}));

async function setup() {
  const [author, other] = [await createUser(), await createUser()];
  const community = await prisma.community.create({
    data: { slug: `c-${author.id}`, name: 'c', description: 'd' },
  });
  await prisma.membership.createMany({
    data: [author, other].map((u) => ({ userId: u.id, communityId: community.id })),
  });
  const makePost = () =>
    prisma.post.create({
      data: { communityId: community.id, authorId: author.id, title: 't', body: 'b' },
    });
  return { author, other, makePost, post: await makePost() };
}

const vote = (body: object) => postVote(jsonRequest('/api/huddle/vote', body), NO_PARAMS);
const award = (body: object) => postAward(jsonRequest('/api/huddle/award', body), NO_PARAMS);
const comment = (body: object) => postComment(jsonRequest('/api/huddle/comments', body), NO_PARAMS);
const points = async (id: string) =>
  (await prisma.user.findUniqueOrThrow({ where: { id }, select: { socialPoints: true } }))
    .socialPoints;

describe('nested replies', () => {
  it('refuses a parent from another post and a reply below level 4', async () => {
    const { other, makePost, post } = await setup();
    signInAs(other);
    const elsewhere = await prisma.comment.create({
      data: { postId: (await makePost()).id, authorId: other.id, body: 'x' },
    });
    expect((await comment({ postId: post.id, parentId: elsewhere.id, body: 'hi' })).status).toBe(
      400
    );

    let parentId: string | null = null;
    for (let level = 1; level <= 4; level++) {
      const res = await comment({ postId: post.id, parentId, body: `level ${level}` });
      expect(res.status).toBe(201);
      parentId = (await res.json()).id;
    }
    const tooDeep = await comment({ postId: post.id, parentId, body: 'level 5' });
    expect(tooDeep.status).toBe(400);
  });
});

describe('social points from votes', () => {
  it('follows the vote value on a post and a comment, and ignores a self vote', async () => {
    const { author, other, post } = await setup();
    const c = await prisma.comment.create({
      data: { postId: post.id, authorId: author.id, body: 'x' },
    });
    signInAs(other);
    for (const [value, total] of [
      [1, 1],
      [-1, -1],
      [0, 0],
    ]) {
      expect((await vote({ postId: post.id, value })).status).toBe(200);
      expect(await points(author.id)).toBe(total);
    }
    await vote({ commentId: c.id, value: 1 });
    expect(await points(author.id)).toBe(1);

    signInAs(author);
    await vote({ postId: post.id, value: 1 });
    await vote({ commentId: c.id, value: -1 });
    expect(await points(author.id)).toBe(1);
  });
});

describe('POST /api/huddle/award', () => {
  it('needs a session', async () => {
    const { post } = await setup();
    signOut();
    expect((await award({ postId: post.id, kind: 'KIND' })).status).toBe(401);
  });

  it('pays the receiver 5 once and refuses own, duplicate and removed targets', async () => {
    const { author, other, post } = await setup();
    signInAs(author);
    expect((await award({ postId: post.id, kind: 'KIND' })).status).toBe(403);

    signInAs(other);
    const ok = await award({ postId: post.id, kind: 'HELPFUL' });
    expect(ok.status).toBe(201);
    expect((await ok.json()).awardsLeftToday).toBe(2);
    expect((await award({ postId: post.id, kind: 'CLEAR' })).status).toBe(409);
    expect(await points(author.id)).toBe(5);

    await prisma.post.update({ where: { id: post.id }, data: { removedAt: new Date() } });
    expect((await award({ postId: post.id, kind: 'CLEAR' })).status).toBe(404);
    expect((await award({ kind: 'CLEAR' })).status).toBe(400);
  });

  it('allows 3 a day, also when requests race', async () => {
    const { author, other, makePost } = await setup();
    const posts = [await makePost(), await makePost(), await makePost(), await makePost()];
    signInAs(other);
    expect((await award({ postId: posts[0].id, kind: 'KIND' })).status).toBe(201);
    const race = await Promise.all(
      posts.slice(1).map((p) => award({ postId: p.id, kind: 'KIND' }))
    );
    expect(race.map((r) => r.status).sort()).toEqual([201, 201, 429]);
    expect(await prisma.award.count()).toBe(3);
    expect(await points(author.id)).toBe(15);
    expect(
      (await (await getMe(getRequest('/api/huddle/me'), NO_PARAMS)).json()).awardsLeftToday
    ).toBe(0);
  });

  it('counts the IST day at any hour: a minute before IST midnight is yesterday, a minute after is today', async () => {
    const { author, other, makePost } = await setup();
    const midnight = playDayStart(new Date()).getTime();
    const row = async (offsetMs: number) => ({
      giverId: other.id,
      receiverId: author.id,
      postId: (await makePost()).id,
      kind: 'KIND' as const,
      createdAt: new Date(midnight + offsetMs),
    });
    await prisma.award.createMany({
      data: [await row(-60_000), await row(-60_000), await row(-60_000)],
    });
    signInAs(other);
    // The three before midnight do not count: this is the first of today.
    expect((await award({ postId: (await makePost()).id, kind: 'KIND' })).status).toBe(201);
    await prisma.award.createMany({ data: [await row(60_000), await row(60_000)] });
    // Three today now (one given, two a minute past midnight): the fourth is refused.
    expect((await award({ postId: (await makePost()).id, kind: 'KIND' })).status).toBe(429);
  });

  it('shows awards and points in the feed and the comment tree', async () => {
    const { author, other, post } = await setup();
    const c = await prisma.comment.create({
      data: { postId: post.id, authorId: author.id, body: 'x' },
    });
    signInAs(other);
    await award({ postId: post.id, kind: 'HELPFUL' });
    await award({ commentId: c.id, kind: 'CLEAR' });

    const feed = await (await getFeed(getRequest('/api/huddle/posts'), NO_PARAMS)).json();
    expect(feed.items[0]).toMatchObject({
      awards: [{ kind: 'HELPFUL', count: 1 }],
      myAward: 'HELPFUL',
      author: { points: 10 },
    });
    const detail = await (
      await getPost(getRequest(`/api/huddle/posts/${post.id}`), {
        params: Promise.resolve({ id: post.id }),
      })
    ).json();
    expect(detail.comments[0]).toMatchObject({
      awards: [{ kind: 'CLEAR', count: 1 }],
      myAward: 'CLEAR',
    });

    signInAs(author);
    const mine = await (await getMe(getRequest('/api/huddle/me'), NO_PARAMS)).json();
    expect(mine).toMatchObject({ points: 10, awardsLeftToday: 3 });
  });
});

describe('parallel votes', () => {
  it('count once per voter on a post and a comment', async () => {
    const { author, other, post } = await setup();
    const c = await prisma.comment.create({
      data: { postId: post.id, authorId: author.id, body: 'x' },
    });
    signInAs(other);
    const ten = (target: object) =>
      Promise.all(Array.from({ length: 10 }, () => vote({ ...target, value: 1 })));
    await ten({ postId: post.id });
    await ten({ commentId: c.id });
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).score).toBe(1);
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: c.id } })).score).toBe(1);
    expect(await points(author.id)).toBe(2);
  });

  it('end where the stored vote says after a simultaneous up and down', async () => {
    const { author, other, post } = await setup();
    signInAs(other);
    await Promise.all([vote({ postId: post.id, value: 1 }), vote({ postId: post.id, value: -1 })]);
    const row = await prisma.postVote.findFirstOrThrow({ where: { postId: post.id } });
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).score).toBe(row.value);
    expect(await points(author.id)).toBe(row.value);
  });
});

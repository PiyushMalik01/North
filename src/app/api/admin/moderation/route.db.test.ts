import { describe, expect, it } from 'vitest';
import { GET, PATCH } from './route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';
import { REPORT_UPHELD } from '@/lib/huddle/points';

const list = (qs = '') => GET(getRequest(`/api/admin/moderation${qs}`), NO_PARAMS);
const patch = (body: unknown) => PATCH(jsonRequest('/api/admin/moderation', body), NO_PARAMS);

async function setup() {
  signInAs(await createUser('ADMIN'));
  const author = await createUser();
  const community = await prisma.community.create({
    data: { slug: `c-${author.id}`, name: 'c', description: 'd' },
  });
  const post = await prisma.post.create({
    data: { communityId: community.id, authorId: author.id, title: 't', body: 'b' },
  });
  return { author, post };
}

const points = async (id: string) =>
  (await prisma.user.findUniqueOrThrow({ where: { id } })).socialPoints;

describe('admin moderation', () => {
  it('refuses a student', async () => {
    signInAs(await createUser());
    expect((await list()).status).toBe(403);
    expect((await patch({ kind: 'post', targetId: 'x', action: 'remove' })).status).toBe(403);
  });

  it('marks an automatic report with its note and leaves human reports alone', async () => {
    const { post } = await setup();
    const reporter = await createUser();
    await prisma.report.create({
      data: { postId: post.id, reporterId: reporter.id, reason: 'SPAM' },
    });
    let { items } = await (await list()).json();
    expect(items[0]).toMatchObject({ auto: false, autoNote: null, reports: 1 });

    await prisma.report.create({
      data: { postId: post.id, reporterId: null, reason: 'SPAM', note: 'Looks like an advert.' },
    });
    ({ items } = await (await list()).json());
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ auto: true, autoNote: 'Looks like an advert.', reports: 2 });
  });

  it('shows a target with more reports than a page as one row, flag kept', async () => {
    const { post } = await setup();
    const reporters = await Promise.all(Array.from({ length: 51 }, () => createUser()));
    await prisma.report.createMany({
      data: reporters.map((r) => ({ postId: post.id, reporterId: r.id, reason: 'SPAM' as const })),
    });
    await prisma.report.create({
      data: { postId: post.id, reporterId: null, reason: 'SPAM', note: 'n' },
    });
    const { items, nextCursor } = await (await list()).json();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ reports: 52, auto: true, autoNote: 'n' });
    expect(nextCursor).toBeNull();
  });

  it('pages by target and survives a report resolved between page loads', async () => {
    const { author, post } = await setup();
    const reporter = await createUser();
    const community = await prisma.community.findFirstOrThrow();
    const posts = [post];
    for (let i = 0; i < 54; i++) {
      posts.push(
        await prisma.post.create({
          data: { communityId: community.id, authorId: author.id, title: `t${i}`, body: 'b' },
        })
      );
    }
    const base = Date.now() - 3_600_000;
    await prisma.report.createMany({
      data: posts.map((p, i) => ({
        postId: p.id,
        reporterId: reporter.id,
        reason: 'SPAM' as const,
        createdAt: new Date(base + i * 1000),
      })),
    });
    const first = await (await list('?status=PENDING')).json();
    expect(first.items).toHaveLength(50);
    // An admin resolves the target the cursor points at, between the two loads.
    await patch({ kind: 'post', targetId: first.items[49].targetId, action: 'approve' });
    const second = await (
      await list(`?status=PENDING&cursor=${encodeURIComponent(first.nextCursor)}`)
    ).json();
    const keys = [...first.items, ...second.items].map((i: { key: string }) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(second.items).toHaveLength(5);
    expect(second.nextCursor).toBeNull();
    // Everything still pending was seen exactly once, bar the one resolved.
    expect(keys.filter((k) => k !== `post:${first.items[49].targetId}`)).toHaveLength(54);
  });

  it('answers 400 to a malformed cursor', async () => {
    await setup();
    expect((await list('?cursor=nonsense')).status).toBe(400);
    expect((await list(`?cursor=${'x'.repeat(500)}`)).status).toBe(400);
  });

  it('charges the author once for a removal, even when PATCHed twice', async () => {
    const { author, post } = await setup();
    const body = { kind: 'post', targetId: post.id, action: 'remove' };
    expect((await patch(body)).status).toBe(200);
    expect((await patch(body)).status).toBe(200);
    expect(await points(author.id)).toBe(-REPORT_UPHELD);
  });

  it('gives the points back on restore, and charges nothing for approve', async () => {
    const { author, post } = await setup();
    await patch({ kind: 'post', targetId: post.id, action: 'approve' });
    expect(await points(author.id)).toBe(0);
    await patch({ kind: 'post', targetId: post.id, action: 'remove' });
    await patch({ kind: 'post', targetId: post.id, action: 'restore' });
    expect(await points(author.id)).toBe(0);
  });

  it('charges the author of a removed comment', async () => {
    const { author, post } = await setup();
    const comment = await prisma.comment.create({
      data: { postId: post.id, authorId: author.id, body: 'c' },
    });
    await patch({ kind: 'comment', targetId: comment.id, action: 'remove' });
    expect(await points(author.id)).toBe(-REPORT_UPHELD);
  });
});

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

  it('pages with a cursor', async () => {
    const { post } = await setup();
    const reporters = await Promise.all(Array.from({ length: 51 }, () => createUser()));
    await prisma.report.createMany({
      data: reporters.map((r) => ({ postId: post.id, reporterId: r.id, reason: 'SPAM' as const })),
    });
    const first = await (await list()).json();
    expect(first.items[0].reports).toBe(50);
    expect(first.nextCursor).toBeTruthy();
    const second = await (await list(`?cursor=${first.nextCursor}`)).json();
    expect(second.items[0].reports).toBe(1);
    expect(second.nextCursor).toBeNull();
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

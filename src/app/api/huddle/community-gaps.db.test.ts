import { describe, expect, it, vi } from 'vitest';

// Posts run the moderation first pass after the response; there is no request scope here.
vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>();
  return { ...actual, after: () => undefined };
});
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { GET as listCommunities, POST as createCommunity } from './communities/route';
import { GET as getCommunity, PATCH as patchCommunity, DELETE as archiveCommunity } from './communities/[slug]/route';
import { POST as join } from './communities/[slug]/membership/route';
import { GET as listPosts, POST as createPost } from './posts/route';
import { GET as getPost } from './posts/[id]/route';
import { POST as vote } from './vote/route';
import { POST as report } from './report/route';
import { POST as startThread } from './threads/route';
import { GET as getMessages, POST as sendMessage } from './threads/[id]/messages/route';
import { GET as moderationQueue, PATCH as moderate } from '../admin/moderation/route';
import { VOTE_GAIN_PER_DAY } from '@/lib/huddle/points';
import { playDay } from '@/lib/play/rules';

const slugParams = (slug: string) => ({ params: Promise.resolve({ slug }) });
const idParams = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (method: string, url: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

async function create(body: Record<string, unknown>) {
  const res = await createCommunity(jsonRequest('/api/huddle/communities', { description: 'A place', ...body }), NO_PARAMS);
  return { res, dto: (await res.json()) as { slug: string; visibility: string } };
}
const joinWith = (slug: string, code?: string) =>
  join(send('POST', `/api/huddle/communities/${slug}/membership`, code ? { code } : undefined), slugParams(slug));
const post = async (slug: string) =>
  (await (await createPost(jsonRequest('/api/huddle/posts', { communitySlug: slug, title: 'Hello there', body: 'Body' }), NO_PARAMS)).json()) as { id: string };
const feed = async (slug?: string) =>
  ((await (await listPosts(getRequest(`/api/huddle/posts${slug ? `?community=${slug}` : ''}`), NO_PARAMS)).json()) as { items: { id: string }[] }).items;
const slugsListed = async () =>
  ((await (await listCommunities(getRequest('/api/huddle/communities'), NO_PARAMS)).json()) as { slug: string }[]).map((c) => c.slug);

describe('private communities', () => {
  it('hides posts from non-members and lets the invite code in', async () => {
    const owner = await createUser();
    signInAs(owner);
    const { dto } = await create({ name: 'Secret Club', visibility: 'PRIVATE' });
    expect(dto.visibility).toBe('PRIVATE');
    const p = await post(dto.slug);
    const detail = await (await getCommunity(getRequest('/x'), slugParams(dto.slug))).json();
    expect(detail.inviteCode).toMatch(/^[A-Za-z0-9_-]{16}$/);

    const outsider = await createUser();
    signInAs(outsider);
    expect(await slugsListed()).not.toContain(dto.slug);
    expect((await feed()).map((x) => x.id)).not.toContain(p.id);
    expect((await feed(dto.slug)).length).toBe(0);
    expect((await getPost(getRequest('/x'), idParams(p.id))).status).toBe(404);
    expect((await vote(jsonRequest('/x', { postId: p.id, value: 1 }), NO_PARAMS)).status).toBe(404);
    const seen = await (await getCommunity(getRequest('/x'), slugParams(dto.slug))).json();
    expect(seen.inviteCode).toBeNull();
    expect(seen.canRead).toBe(false);

    expect((await joinWith(dto.slug)).status).toBe(403);
    expect((await joinWith(dto.slug, 'WRONGcodeWRONGcode')).status).toBe(403);
    expect((await joinWith(dto.slug, detail.inviteCode)).status).toBe(204);
    expect((await feed(dto.slug)).map((x) => x.id)).toContain(p.id);
  });

  it('rotating the code stops the old link', async () => {
    const owner = await createUser();
    signInAs(owner);
    const { dto } = await create({ name: 'Rotating Club', visibility: 'PRIVATE' });
    const first = (await (await getCommunity(getRequest('/x'), slugParams(dto.slug))).json()).inviteCode;
    const after = await (await patchCommunity(send('PATCH', '/x', { rotateCode: true }), slugParams(dto.slug))).json();
    expect(after.inviteCode).not.toBe(first);
    signInAs(await createUser());
    expect((await joinWith(dto.slug, first)).status).toBe(403);
    expect((await joinWith(dto.slug, after.inviteCode)).status).toBe(204);
  });
});

describe('college communities', () => {
  it('only verified members of that college find and join it', async () => {
    const college = await prisma.college.create({ data: { slug: 'iit-test', name: 'IIT Test', status: 'APPROVED' } });
    const owner = await createUser();
    await prisma.collegeMember.create({ data: { userId: owner.id, collegeId: college.id, status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() } });
    signInAs(owner);
    const { dto } = await create({ name: 'IIT Coders', visibility: 'COLLEGE' });

    const classmate = await createUser();
    await prisma.collegeMember.create({ data: { userId: classmate.id, collegeId: college.id, status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() } });
    const pending = await createUser();
    await prisma.collegeMember.create({ data: { userId: pending.id, collegeId: college.id, status: 'PENDING' } });
    const stranger = await createUser();

    signInAs(stranger);
    expect(await slugsListed()).not.toContain(dto.slug);
    expect((await getCommunity(getRequest('/x'), slugParams(dto.slug))).status).toBe(404);
    expect((await joinWith(dto.slug)).status).toBe(403);

    signInAs(pending);
    expect((await joinWith(dto.slug)).status).toBe(403);

    signInAs(classmate);
    expect(await slugsListed()).toContain(dto.slug);
    expect((await joinWith(dto.slug)).status).toBe(204);
  });

  it('refuses a college community from someone without a verified college', async () => {
    signInAs(await createUser());
    const { res } = await create({ name: 'No College', visibility: 'COLLEGE' });
    expect(res.status).toBe(400);
  });
});

describe('editing and archiving', () => {
  it('lets only the owner edit, and archiving hides it everywhere', async () => {
    const owner = await createUser();
    signInAs(owner);
    const { dto } = await create({ name: 'Old Name' });
    const p = await post(dto.slug);

    signInAs(await createUser());
    expect((await patchCommunity(send('PATCH', '/x', { name: 'Hijacked' }), slugParams(dto.slug))).status).toBe(403);
    expect((await archiveCommunity(send('DELETE', '/x'), slugParams(dto.slug))).status).toBe(403);

    signInAs(owner);
    const edited = await (await patchCommunity(send('PATCH', '/x', { name: 'New Name', description: 'Fresh' }), slugParams(dto.slug))).json();
    expect(edited.name).toBe('New Name');
    expect(edited.slug).toBe(dto.slug);
    expect((await archiveCommunity(send('DELETE', '/x'), slugParams(dto.slug))).status).toBe(204);
    expect(await slugsListed()).not.toContain(dto.slug);
    expect((await feed()).map((x) => x.id)).not.toContain(p.id);
    expect((await createPost(jsonRequest('/api/huddle/posts', { communitySlug: dto.slug, title: 'After archive', body: 'x' }), NO_PARAMS)).status).toBe(404);
    expect((await patchCommunity(send('PATCH', '/x', { restore: true }), slugParams(dto.slug))).status).toBe(403);

    signInAs(await createUser('ADMIN'));
    const restored = await (await patchCommunity(send('PATCH', '/x', { restore: true }), slugParams(dto.slug))).json();
    expect(restored.archived).toBe(false);
  });

  it('refuses a name another community already has', async () => {
    signInAs(await createUser());
    await create({ name: 'Taken Name' });
    const { dto } = await create({ name: 'Free Name' });
    expect((await patchCommunity(send('PATCH', '/x', { name: 'taken  name' }), slugParams(dto.slug))).status).toBe(409);
  });
});

describe('reporting a chat message', () => {
  it('lets a participant report, an admin remove, and hides the text', async () => {
    const a = await createUser();
    const b = await createUser();
    signInAs(a);
    const thread = (await (await startThread(jsonRequest('/x', { userIds: [b.id] }), NO_PARAMS)).json()) as { id: string };
    const msg = (await (await sendMessage(jsonRequest('/x', { body: 'something nasty' }), idParams(thread.id))).json()) as { id: string };

    expect((await report(jsonRequest('/x', { messageId: msg.id, reason: 'HARASSMENT' }), NO_PARAMS)).status).toBe(400);
    signInAs(await createUser());
    expect((await report(jsonRequest('/x', { messageId: msg.id, reason: 'HARASSMENT' }), NO_PARAMS)).status).toBe(403);
    signInAs(b);
    expect((await report(jsonRequest('/x', { messageId: msg.id, reason: 'HARASSMENT' }), NO_PARAMS)).status).toBe(201);
    expect((await report(jsonRequest('/x', { messageId: msg.id, reason: 'HARASSMENT' }), NO_PARAMS)).status).toBe(201);
    expect(await prisma.report.count({ where: { messageId: msg.id } })).toBe(1);

    signInAs(await createUser('ADMIN'));
    const queue = await (await moderationQueue(getRequest('/api/admin/moderation?status=PENDING'), NO_PARAMS)).json();
    const item = queue.items.find((i: { kind: string }) => i.kind === 'message');
    expect(item.excerpt).toBe('something nasty');
    expect(item.postId).toBeNull();
    expect((await moderate(send('PATCH', '/x', { kind: 'message', targetId: msg.id, action: 'remove' }), NO_PARAMS)).status).toBe(200);

    signInAs(b);
    const page = await (await getMessages(getRequest('/x'), idParams(thread.id))).json();
    expect(page.items[0]).toMatchObject({ id: msg.id, body: '', removed: true });
  });
});

describe('vote points', () => {
  it('stops at the daily cap and takes back exactly what a vote gave', async () => {
    const author = await createUser();
    signInAs(author);
    const { dto } = await create({ name: 'Points Place' });
    const p = await post(dto.slug);
    const voters = await Promise.all(Array.from({ length: 3 }, () => createUser()));
    // One point left for today, on the same IST day the server counts.
    await prisma.socialPointDay.create({ data: { userId: author.id, day: playDay(new Date()), gained: VOTE_GAIN_PER_DAY - 1 } });

    const pointsOf = async () => (await prisma.user.findUniqueOrThrow({ where: { id: author.id } })).socialPoints;
    const start = await pointsOf();
    for (const v of voters) {
      signInAs(v);
      expect((await vote(jsonRequest('/x', { postId: p.id, value: 1 }), NO_PARAMS)).status).toBe(200);
    }
    // Only one point was left today; the score still counts all three.
    expect(await pointsOf()).toBe(start + 1);
    expect((await prisma.post.findUniqueOrThrow({ where: { id: p.id } })).score).toBe(3);

    // The voter whose vote gave nothing takes nothing back.
    signInAs(voters[2]);
    await vote(jsonRequest('/x', { postId: p.id, value: 0 }), NO_PARAMS);
    expect(await pointsOf()).toBe(start + 1);
    // The one that gave a point takes it back, and the allowance is not refunded.
    signInAs(voters[0]);
    await vote(jsonRequest('/x', { postId: p.id, value: 0 }), NO_PARAMS);
    expect(await pointsOf()).toBe(start);
    await vote(jsonRequest('/x', { postId: p.id, value: 1 }), NO_PARAMS);
    expect(await pointsOf()).toBe(start);
  });
});

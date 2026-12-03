import { describe, expect, it } from 'vitest';
import type { User } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { GET as listThreads, POST as startThread } from './threads/route';
import { GET as getMessages, POST as sendMessage } from './threads/[id]/messages/route';
import { POST as readThread } from './threads/[id]/read/route';
import { POST as leaveThread } from './threads/[id]/leave/route';
import { GET as listBlocks, POST as blockUser, DELETE as unblockUser } from './blocks/route';
import { GET as searchUsers } from './users/route';

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const start = (body: unknown) => startThread(jsonRequest('/api/huddle/threads', body), NO_PARAMS);
const send = (id: string, body: unknown) =>
  sendMessage(jsonRequest(`/api/huddle/threads/${id}/messages`, body), params(id));
const block = (userId: string) => blockUser(jsonRequest('/api/huddle/blocks', { userId }), NO_PARAMS);
const unblock = (userId: string) =>
  unblockUser(
    new Request('http://localhost/api/huddle/blocks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    }),
    NO_PARAMS,
  );
const search = (q: string) => searchUsers(getRequest(`/api/huddle/users?q=${q}`), NO_PARAMS);

async function pair() {
  const a = await createUser();
  const b = await createUser();
  signInAs(a);
  const res = await start({ userIds: [b.id] });
  return { a, b, thread: (await res.json()) as { id: string } };
}

const forbiddenBody = async (res: Response) => ({ status: res.status, body: await res.json() });

describe('thread gate', () => {
  it('keeps non-members out and 404s a missing thread', async () => {
    const { thread } = await pair();
    signInAs(await createUser());
    expect((await getMessages(getRequest(`/x`), params(thread.id))).status).toBe(403);
    expect((await send(thread.id, { body: 'hi' })).status).toBe(403);
    expect(
      (await readThread(jsonRequest('/x', { messageId: 'm' }), params(thread.id))).status,
    ).toBe(403);
    expect((await getMessages(getRequest(`/x`), params('nope'))).status).toBe(404);
  });
});

describe('start a chat', () => {
  it('creates a direct chat once and reuses it', async () => {
    const { a, b, thread } = await pair();
    signInAs(b);
    const again = await start({ userIds: [a.id] });
    expect(again.status).toBe(200);
    expect((await again.json()).id).toBe(thread.id);
    expect(await prisma.thread.count()).toBe(1);
  });

  it('answers 200 for every reopen of an existing chat, spending no budget', async () => {
    const { b } = await pair();
    for (let i = 0; i < 11; i++) expect((await start({ userIds: [b.id] })).status).toBe(200);
  });

  it('makes a group only from two or more people', async () => {
    const [a, b] = [await createUser(), await createUser()];
    signInAs(a);
    expect((await start({ userIds: [b.id], name: 'Crew' })).status).toBe(400);
  });

  it('makes one thread from two simultaneous requests', async () => {
    const a = await createUser();
    const b = await createUser();
    signInAs(a);
    await Promise.all([start({ userIds: [b.id] }), start({ userIds: [b.id] })]);
    expect(await prisma.thread.count()).toBe(1);
  });

  it('needs a name for a group and records the owner', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    signInAs(a);
    expect((await start({ userIds: [b.id, c.id] })).status).toBe(400);
    const res = await start({ userIds: [b.id, c.id], name: ' Study ' });
    expect(res.status).toBe(201);
    const dto = await res.json();
    expect(dto).toMatchObject({ type: 'GROUP', title: 'Study', owned: true, otherUserId: null });
  });

  it('refuses unknown, suspended and blocking users alike, and your own id', async () => {
    const a = await createUser();
    const gone = await createUser();
    const blocker = await createUser();
    await prisma.user.update({ where: { id: gone.id }, data: { status: 'SUSPENDED' } });
    await prisma.userBlock.create({ data: { blockerId: blocker.id, blockedId: a.id } });
    signInAs(a);
    const unknown = await forbiddenBody(await start({ userIds: ['nobody'] }));
    const suspended = await forbiddenBody(await start({ userIds: [gone.id] }));
    const blocking = await forbiddenBody(await start({ userIds: [blocker.id] }));
    expect(unknown.status).toBe(403);
    expect(suspended).toEqual(unknown);
    expect(blocking).toEqual(unknown);
    expect((await start({ userIds: [a.id] })).status).toBe(400);
  });
});

describe('leave a chat', () => {
  it('passes ownership to the earliest member and deletes the empty thread', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    signInAs(a);
    const { id } = await (await start({ userIds: [b.id, c.id], name: 'g' })).json();
    await prisma.threadParticipant.update({
      where: { threadId_userId: { threadId: id, userId: c.id } },
      data: { joinedAt: new Date(Date.now() - 60_000) },
    });

    const leave = () => leaveThread(jsonRequest('/x', {}), params(id));
    expect((await leave()).status).toBe(200);
    expect(await prisma.threadParticipant.count({ where: { threadId: id, userId: a.id } })).toBe(0);
    expect((await prisma.thread.findUnique({ where: { id } }))?.ownerId).toBe(c.id);

    signInAs(c);
    await leave();
    signInAs(b);
    await leave();
    expect(await prisma.thread.findUnique({ where: { id } })).toBeNull();
  });
});

describe('blocks', () => {
  it('is idempotent, lists, and can be undone', async () => {
    const a = await createUser();
    const b = await createUser();
    signInAs(a);
    expect((await block(b.id)).status).toBe(200);
    expect((await block(b.id)).status).toBe(200);
    expect(await prisma.userBlock.count()).toBe(1);
    expect((await (await listBlocks(getRequest('/x'), NO_PARAMS)).json()).map((u: User) => u.id)).toEqual([b.id]);
    await unblock(b.id);
    expect(await prisma.userBlock.count()).toBe(0);
  });

  it('stops the blocked person starting a chat or messaging, with the usual 403', async () => {
    const { a, b, thread } = await pair();
    const plain = await forbiddenBody(await start({ userIds: ['nobody'] }));
    await block(b.id);
    expect((await send(thread.id, { body: 'hi' })).status).toBe(403);
    signInAs(b);
    const refusedSend = await forbiddenBody(await send(thread.id, { body: 'hi' }));
    expect(refusedSend).toEqual(plain);
    expect(await forbiddenBody(await start({ userIds: [a.id] }))).toEqual(plain);
  });

  it('leaves groups alone', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    signInAs(a);
    const { id } = await (await start({ userIds: [b.id, c.id], name: 'g' })).json();
    await block(b.id);
    signInAs(b);
    expect((await send(id, { body: 'hi' })).status).toBe(201);
  });

  it('hides the blocker from search and the blocked chat from the list', async () => {
    const { a, b } = await pair();
    expect((await (await search('Test')).json()).map((u: User) => u.id)).toEqual([b.id]);
    await block(b.id);
    expect(await (await listThreads(getRequest('/x'), NO_PARAMS)).json()).toEqual([]);
    signInAs(b);
    expect((await (await search('Test')).json())).toEqual([]);
    expect((await (await search('Test')).json()).some((u: User) => u.id === a.id)).toBe(false);
  });
});

describe('people search', () => {
  it('needs a session and returns only id, name and college', async () => {
    signOut();
    expect((await search('Test')).status).toBe(401);
    const a = await createUser();
    const b = await createUser();
    await prisma.user.update({ where: { id: b.id }, data: { college: 'NIT' } });
    signInAs(a);
    expect((await search('Te')).status).toBe(400);
    const rows = await (await search('test%20user')).json();
    expect(rows).toEqual([{ id: b.id, name: b.name, college: 'NIT' }]);
  });
});

describe('people search wildcards', () => {
  it('treats % and _ as plain characters', async () => {
    const a = await createUser();
    const b = await createUser();
    await prisma.user.update({ where: { id: b.id }, data: { name: 'Snake_case Person' } });
    signInAs(a);
    expect(await (await search('%25%25%25')).json()).toEqual([]);
    expect(await (await search('___')).json()).toEqual([]);
    const hit = await (await search('Snake_case')).json();
    expect(hit.map((u: User) => u.id)).toEqual([b.id]);
  });
});

describe('message dedupe', () => {
  it('stores a repeated clientId once and returns the same message', async () => {
    const { thread } = await pair();
    const first = await send(thread.id, { body: 'hi', clientId: 'c1' });
    const second = await send(thread.id, { body: 'hi', clientId: 'c1' });
    expect([first.status, second.status]).toEqual([201, 200]);
    expect((await second.json()).id).toBe((await first.json()).id);
    const both = await Promise.all([
      send(thread.id, { body: 'x', clientId: 'c2' }),
      send(thread.id, { body: 'x', clientId: 'c2' }),
    ]);
    expect(both.every((r) => r.status < 300)).toBe(true);
    expect(await prisma.message.count()).toBe(2);
    expect((await send(thread.id, { body: 'x', clientId: '' })).status).toBe(400);
  });
});

describe('sessions', () => {
  it('answer 401 on every new route', async () => {
    signOut();
    const id = params('t');
    const codes = [
      (await startThread(jsonRequest('/x', {}), NO_PARAMS)).status,
      (await leaveThread(jsonRequest('/x', {}), id)).status,
      (await listBlocks(getRequest('/x'), NO_PARAMS)).status,
      (await block('u')).status,
      (await unblock('u')).status,
    ];
    expect(codes).toEqual([401, 401, 401, 401, 401]);
  });
});

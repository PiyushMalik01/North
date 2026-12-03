import { describe, expect, it } from 'vitest';
import { GET } from './route';
import { POST as READ } from './read/route';
import { prisma } from '@/lib/prisma';
import { notify, prune, KEEP_PER_USER } from '@/lib/notifications/service';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const get = () => GET(new Request('http://localhost/api/notifications'), NO_PARAMS);
const read = (body: unknown) => READ(jsonRequest('/api/notifications/read', body), NO_PARAMS);

describe('notify', () => {
  it('stores a message once per key', async () => {
    const user = await createUser();
    const first = await notify(user.id, {
      kind: 'REMINDER',
      title: 'Study today',
      body: 'One hour',
      key: 'tt:1',
    });
    const again = await notify(user.id, {
      kind: 'REMINDER',
      title: 'Study today',
      body: 'One hour',
      key: 'tt:1',
    });
    expect(first).not.toBeNull();
    expect(again).toBeNull();
    expect(await prisma.notification.count({ where: { userId: user.id } })).toBe(1);
  });

  it('lets two learners use the same key, and repeats without a key', async () => {
    const a = await createUser();
    const b = await createUser();
    await notify(a.id, { kind: 'SYSTEM', title: 'Hi', body: '', key: 'k' });
    await notify(b.id, { kind: 'SYSTEM', title: 'Hi', body: '', key: 'k' });
    await notify(a.id, { kind: 'SYSTEM', title: 'Again', body: '' });
    await notify(a.id, { kind: 'SYSTEM', title: 'Again', body: '' });
    expect(await prisma.notification.count({ where: { userId: a.id } })).toBe(3);
    expect(await prisma.notification.count({ where: { userId: b.id } })).toBe(1);
  });

  it('refuses an outside link and an empty title', async () => {
    const user = await createUser();
    await expect(
      notify(user.id, { kind: 'SYSTEM', title: 'x', body: '', link: 'https://evil.example' })
    ).rejects.toThrow();
    await expect(notify(user.id, { kind: 'SYSTEM', title: '  ', body: '' })).rejects.toThrow();
  });

  it('prunes beyond the per-learner limit, oldest first', async () => {
    const user = await createUser();
    const base = Date.now() - 1_000_000;
    await prisma.notification.createMany({
      data: Array.from({ length: KEEP_PER_USER + 5 }, (_, i) => ({
        userId: user.id,
        kind: 'SYSTEM' as const,
        title: `m${i}`,
        body: '',
        createdAt: new Date(base + i * 1000),
      })),
    });
    expect(await prune(user.id)).toBe(5);
    const oldest = await prisma.notification.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(oldest?.title).toBe('m5');
  });
});

describe('GET /api/notifications', () => {
  it('needs a session', async () => {
    signOut();
    expect((await get()).status).toBe(401);
  });

  it('returns only the learner own notifications and published announcements, newest first', async () => {
    const me = await createUser();
    const other = await createUser();
    await notify(other.id, { kind: 'SYSTEM', title: 'not mine', body: '' });
    await prisma.notification.create({
      data: {
        userId: me.id,
        kind: 'REMINDER',
        title: 'old',
        body: '',
        createdAt: new Date(Date.now() - 60_000),
      },
    });
    await prisma.announcement.create({ data: { title: 'to all', body: 'hello' } });
    await prisma.announcement.create({
      data: { title: 'future', body: '', publishedAt: new Date(Date.now() + 3_600_000) },
    });

    signInAs(me);
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items.map((i: { title: string }) => i.title)).toEqual(['to all', 'old']);
    expect(body.items[0]).toMatchObject({ source: 'announcement', read: false });
    expect(body.unread).toBe(2);
  });
});

describe('POST /api/notifications/read', () => {
  it('marks chosen ids read without touching another learner', async () => {
    const me = await createUser();
    const other = await createUser();
    const mine = await notify(me.id, { kind: 'SYSTEM', title: 'mine', body: '' });
    const theirs = await notify(other.id, { kind: 'SYSTEM', title: 'theirs', body: '' });
    const ann = await prisma.announcement.create({ data: { title: 'all', body: '' } });

    signInAs(me);
    const res = await read({ ids: [`n:${mine!.id}`, `n:${theirs!.id}`, `a:${ann.id}`] });
    expect(res.status).toBe(200);
    expect((await res.json()).unread).toBe(0);
    expect(
      (await prisma.notification.findUnique({ where: { id: theirs!.id } }))?.readAt
    ).toBeNull();

    // A second mark is harmless.
    expect((await read({ ids: [`a:${ann.id}`] })).status).toBe(200);
    expect(await prisma.announcementRead.count()).toBe(1);
  });

  it('marks everything read, and keeps a later announcement unread', async () => {
    const me = await createUser();
    await notify(me.id, { kind: 'SYSTEM', title: 'a', body: '' });
    await notify(me.id, { kind: 'SYSTEM', title: 'b', body: '' });
    await prisma.announcement.create({ data: { title: 'x', body: '' } });
    signInAs(me);
    expect((await (await read({ all: true })).json()).unread).toBe(0);
    await prisma.announcement.create({ data: { title: 'y', body: '' } });
    expect((await (await get()).json()).unread).toBe(1);
  });

  it('answers 400 for a bad body', async () => {
    signInAs(await createUser());
    expect((await read({ ids: [] })).status).toBe(400);
    expect((await read({ ids: ['DROP TABLE'] })).status).toBe(400);
    expect((await read({ all: false })).status).toBe(400);
  });
});

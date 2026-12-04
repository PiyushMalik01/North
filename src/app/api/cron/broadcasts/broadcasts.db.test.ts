import * as service from '@/lib/notifications/service';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { fanOut } from '@/lib/broadcasts/fanout';
import { NO_PARAMS, createUser } from '@/test/db/helpers';
import { addMember, createCollege } from '@/test/db/college-members';
import { makeEvent, inDays } from '@/test/db/events';
import { prisma } from '@/lib/prisma';

const cron = (secret?: string) =>
  new Request('http://localhost/api/cron/broadcasts', secret ? { headers: { authorization: `Bearer ${secret}` } } : {});
const run = () => GET(cron('s3'), NO_PARAMS);
const MIN = 60_000;

async function college() {
  const c = await createCollege('c.edu.in');
  const admin = await addMember(c.id, 'COLLEGE_ADMIN');
  const student = await addMember(c.id);
  return { c, admin, student };
}

describe('/api/cron/broadcasts', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('refuses without the secret', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await GET(cron('x'), NO_PARAMS)).status).toBe(503);
    vi.stubEnv('CRON_SECRET', 's3');
    expect((await GET(cron(), NO_PARAMS)).status).toBe(401);
    expect((await GET(cron('bad'), NO_PARAMS)).status).toBe(401);
  });

  it('finishes an old unsent broadcast once and leaves a fresh one alone', async () => {
    vi.stubEnv('CRON_SECRET', 's3');
    const { c, admin, student } = await college();
    const old = await prisma.broadcast.create({
      data: { collegeId: c.id, authorId: admin.id, title: 'Old', body: 'an old unsent one', createdAt: new Date(Date.now() - 5 * MIN) },
    });
    const fresh = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'Fresh', body: 'just posted now' } });
    expect(await (await run()).json()).toMatchObject({ finished: 1 });
    expect(await prisma.notification.count({ where: { userId: student.id, key: `broadcast:${old.id}` } })).toBe(1);
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: old.id } })).sentAt).not.toBeNull();
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: fresh.id } })).sentAt).toBeNull();
    await run();
    expect(await prisma.notification.count({ where: { key: `broadcast:${old.id}` } })).toBe(1);
  });

  it('a second fan-out sends nothing new', async () => {
    const { c, admin } = await college();
    const b = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'Hi', body: 'a body that is long' } });
    expect(await fanOut(b)).toBe(1);
    expect(await fanOut(b)).toBe(0);
  });

  it('sends a due reminder once, as REMINDER, and not before it is due', async () => {
    vi.stubEnv('CRON_SECRET', 's3');
    const { c, admin, student } = await college();
    const base = { collegeId: c.id, authorId: admin.id, title: 'Form due', body: 'hand in the form', sentAt: new Date() };
    const due = await prisma.broadcast.create({ data: { ...base, remindAt: new Date(Date.now() - MIN) } });
    await prisma.broadcast.create({ data: { ...base, remindAt: inDays(1) } });
    await run();
    await run();
    const rows = await prisma.notification.findMany({ where: { key: `broadcast-remind:${due.id}` } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: student.id, kind: 'REMINDER' });
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: due.id } })).remindedAt).not.toBeNull();
    expect(await prisma.notification.count({ where: { key: { startsWith: 'broadcast-remind:' } } })).toBe(1);
  });

  it('reaches every member of a college larger than one batch, then sets sentAt', async () => {
    const { c, admin } = await college();
    const users = Array.from({ length: 230 }, (_, i) => ({ email: `bulk${i}-${Date.now()}@test.local`, name: `Bulk ${i}` }));
    await prisma.user.createMany({ data: users });
    const ids = await prisma.user.findMany({ where: { email: { startsWith: 'bulk' } }, select: { id: true } });
    await prisma.collegeMember.createMany({
      data: ids.map((u) => ({ userId: u.id, collegeId: c.id, status: 'ACTIVE' as const, verifiedBy: 'PLATFORM_ADMIN' as const, verifiedAt: new Date() })),
    });
    const b = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'All', body: 'a body that is long', createdAt: new Date(Date.now() - 5 * MIN) } });
    vi.stubEnv('CRON_SECRET', 's3');
    await run();
    expect(await prisma.notification.count({ where: { key: `broadcast:${b.id}` } })).toBe(231);
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: b.id } })).sentAt).not.toBeNull();
  });

  it('a failing broadcast does not block the others and is retried later', async () => {
    vi.stubEnv('CRON_SECRET', 's3');
    const { c, admin, student } = await college();
    const old = new Date(Date.now() - 5 * MIN);
    const poison = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'Bad', body: 'a body that is long', createdAt: new Date(old.getTime() - 1000) } });
    const good = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'Good', body: 'a body that is long', createdAt: old } });
    const real = service.notify;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(service, 'notify').mockImplementation((u, i) => (i.key === `broadcast:${poison.id}` ? Promise.reject(new Error('boom')) : real(u, i)));
    expect(await (await run()).json()).toMatchObject({ finished: 1 });
    expect(await prisma.notification.count({ where: { userId: student.id, key: `broadcast:${good.id}` } })).toBe(1);
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: poison.id } })).sentAt).toBeNull();
    vi.restoreAllMocks();
    await run();
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id: poison.id } })).sentAt).not.toBeNull();
  });

  it('tells registrants of an event starting within a day, once', async () => {
    vi.stubEnv('CRON_SECRET', 's3');
    const [a, b] = [await createUser(), await createUser()];
    const soon = await makeEvent({ startsAt: new Date(Date.now() + 5 * 3_600_000) });
    const later = await makeEvent({ startsAt: inDays(3) });
    await prisma.eventRegistration.createMany({
      data: [{ eventId: soon.id, userId: a.id }, { eventId: later.id, userId: a.id }, { eventId: soon.id, userId: b.id }],
    });
    expect(await (await run()).json()).toMatchObject({ eventsSoon: 2 });
    expect(await (await run()).json()).toMatchObject({ eventsSoon: 0 });
    const rows = await prisma.notification.findMany({ where: { kind: 'EVENT' } });
    expect(rows.map((r) => r.key)).toEqual([`event:soon:${soon.id}`, `event:soon:${soon.id}`]);
    expect(rows[0].link).toBe('/flare');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as learner } from './route';
import { PUT as subscribe } from './subscriptions/route';
import { GET as unsubscribe } from './unsubscribe/route';
import { GET as adminList, POST as createIssue } from '../admin/newsletter/route';
import { PUT as editIssue } from '../admin/newsletter/[id]/route';
import { POST as sendIssue } from '../admin/newsletter/[id]/send/route';
import { GET as cronNewsletter } from '../cron/newsletter/route';
import { GET as cronReminders } from '../cron/reminders/route';
import { prisma } from '@/lib/prisma';
import { outbox } from '@/lib/email/transport';
import { deliverPending } from '@/lib/newsletter/service';
import { unsubscribeToken } from '@/lib/newsletter/token';
import { playDay } from '@/lib/play/rules';
import { NO_PARAMS, createSkillTree, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { addMember, createCollege } from '@/test/db/college-members';

const put = (url: string, body: unknown) =>
  new Request(`http://localhost${url}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const issue = (nodeId: string) => ({
  nodeId,
  title: 'This week',
  summary: 'Two good reads.',
  items: [{ title: 'Read me', url: 'https://example.dev/a', note: 'Short.' }],
});
const cron = (secret?: string) =>
  new Request(
    'http://localhost/api/cron/newsletter',
    secret ? { headers: { authorization: `Bearer ${secret}` } } : {}
  );

describe('newsletter', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('runs from subscription to inbox to one email each, and unsubscribes by link', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.stubEnv('AUTH_SECRET', 'test-secret');
    const { first } = await createSkillTree();
    const [a, b, outsider] = [await createUser(), await createUser(), await createUser()];

    for (const u of [a, b]) {
      signInAs(u);
      expect(
        (
          await subscribe(
            put('/api/newsletter/subscriptions', { nodeId: first.id, subscribed: true }),
            NO_PARAMS
          )
        ).status
      ).toBe(200);
    }
    expect(
      (
        await subscribe(
          put('/api/newsletter/subscriptions', { nodeId: 'nope', subscribed: true }),
          NO_PARAMS
        )
      ).status
    ).toBe(404);

    signInAs(await createUser('ADMIN'));
    const created = await (
      await createIssue(
        jsonRequest('http://localhost/api/admin/newsletter', issue(first.id)),
        NO_PARAMS
      )
    ).json();
    const bad = {
      ...issue(first.id),
      items: [{ title: 'x', url: 'javascript:alert(1)', note: '' }],
    };
    expect(
      (await createIssue(jsonRequest('http://localhost/api/admin/newsletter', bad), NO_PARAMS))
        .status
    ).toBe(400);

    const before = outbox.length;
    const sent = await (
      await sendIssue(new Request('http://localhost', { method: 'POST' }), ctx(created.id))
    ).json();
    expect(sent).toMatchObject({ subscribers: 2, sent: 2, failed: 0, finished: 1 });
    expect(outbox.length - before).toBe(2);
    expect(outbox.at(-1)?.headers?.['List-Unsubscribe']).toContain('/api/newsletter/unsubscribe?');

    // Sent issues are frozen, and a second send or batch emails nobody again.
    expect(
      (
        await editIssue(
          put(`/api/admin/newsletter/${created.id}`, issue(first.id)),
          ctx(created.id)
        )
      ).status
    ).toBe(409);
    expect(
      (await sendIssue(new Request('http://localhost', { method: 'POST' }), ctx(created.id))).status
    ).toBe(409);
    expect(await deliverPending()).toMatchObject({ sent: 0 });
    expect(outbox.length - before).toBe(2);

    const admin = await (await adminList(new Request('http://localhost'), NO_PARAMS)).json();
    expect(admin.issues[0]).toMatchObject({ status: 'SENT', deliveries: { SENT: 2 } });
    expect(admin.transport).toBe('log');

    // Inbox and the learner view.
    expect(await prisma.notification.count({ where: { key: `newsletter:${created.id}` } })).toBe(2);
    signInAs(a);
    const view = await (await learner(new Request('http://localhost'), NO_PARAMS)).json();
    expect(view.issues).toHaveLength(1);
    expect(view.skills.find((s: { nodeId: string }) => s.nodeId === first.id).subscribed).toBe(
      true
    );
    signInAs(outsider);
    expect(
      (await (await learner(new Request('http://localhost'), NO_PARAMS)).json()).issues
    ).toHaveLength(0);

    // Unsubscribe link: a forged token does nothing, the real one works without a session.
    signOut();
    const link = (t: string) =>
      new Request(`http://localhost/api/newsletter/unsubscribe?u=${a.id}&n=${first.id}&t=${t}`);
    expect((await unsubscribe(link('forged'), NO_PARAMS)).status).toBe(400);
    expect((await unsubscribe(link(unsubscribeToken(b.id, first.id)), NO_PARAMS)).status).toBe(400);
    expect((await unsubscribe(link(unsubscribeToken(a.id, first.id)), NO_PARAMS)).status).toBe(200);
    expect(await prisma.newsletterSubscription.count({ where: { userId: a.id } })).toBe(0);
  });

  it('is for admins only and drafts only can change', async () => {
    const { first } = await createSkillTree();
    signInAs(await createUser());
    expect(
      (
        await createIssue(
          jsonRequest('http://localhost/api/admin/newsletter', issue(first.id)),
          NO_PARAMS
        )
      ).status
    ).toBe(403);
  });
});

describe('cron routes', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('refuse everything until CRON_SECRET is set, then need it', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await cronNewsletter(cron('x'), NO_PARAMS)).status).toBe(503);
    vi.stubEnv('CRON_SECRET', 'cron-secret');
    expect((await cronNewsletter(cron(), NO_PARAMS)).status).toBe(401);
    expect((await cronNewsletter(cron('wrong'), NO_PARAMS)).status).toBe(401);
    expect((await cronNewsletter(cron('cron-secret'), NO_PARAMS)).status).toBe(200);
  });

  it('reminds once a day those with study planned and nothing ticked', async () => {
    vi.stubEnv('CRON_SECRET', 'cron-secret');
    const { first, second } = await createSkillTree();
    const day = playDay(new Date());
    const [planned, ticked, idle] = [await createUser(), await createUser(), await createUser()];
    await prisma.studySession.createMany({
      data: [
        { userId: planned.id, day, nodeId: first.id, minutes: 45, order: 0 },
        { userId: planned.id, day, nodeId: second.id, minutes: 30, order: 1 },
        { userId: ticked.id, day, nodeId: first.id, minutes: 45, order: 0, status: 'DONE' },
        { userId: ticked.id, day, nodeId: second.id, minutes: 30, order: 1 },
      ],
    });
    const run = async () =>
      (
        await (
          await cronReminders(
            new Request('http://localhost', { headers: { authorization: 'Bearer cron-secret' } }),
            NO_PARAMS
          )
        ).json()
      ).reminded;
    expect(await run()).toBe(1);
    expect(await run()).toBe(0);
    const note = await prisma.notification.findFirstOrThrow({ where: { userId: planned.id } });
    expect(note).toMatchObject({
      kind: 'REMINDER',
      title: "Today's study: 1 h 15 min",
      link: '/chart/timetable',
    });
    expect(
      await prisma.notification.count({ where: { userId: { in: [ticked.id, idle.id] } } })
    ).toBe(0);
  });

  it('shows and subscribes to a college tree skill only to members of that college', async () => {
    const [a, b] = [await createCollege(`na${Date.now()}.edu`), await createCollege(`nb${Date.now()}.edu`)];
    const { tree, first } = await createSkillTree();
    await prisma.skillTree.update({ where: { id: tree.id }, data: { ownerType: 'COLLEGE', collegeId: a.id } });
    const [inA, inB] = [await addMember(a.id), await addMember(b.id)];
    const subscribeTo = () =>
      subscribe(put('/api/newsletter/subscriptions', { nodeId: first.id, subscribed: true }), NO_PARAMS);
    const seen = async () =>
      ((await (await learner(new Request('http://localhost/api/newsletter'), NO_PARAMS)).json()).skills as { nodeId: string }[]).map((x) => x.nodeId);

    signInAs(inB);
    expect(await seen()).not.toContain(first.id);
    expect((await subscribeTo()).status).toBe(404);
    expect(await prisma.newsletterSubscription.count()).toBe(0);

    signInAs(inA);
    expect(await seen()).toContain(first.id);
    expect((await subscribeTo()).status).toBe(200);
  });
});

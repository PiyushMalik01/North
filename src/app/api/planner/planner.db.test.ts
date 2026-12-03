import { describe, expect, it, vi } from 'vitest';
import { GET as getTimetable, PUT as putTimetable } from './timetable/route';
import { POST as tick } from './sessions/route';
import { GET as getLife } from './life/route';
import { POST as addCheckpoint } from './checkpoints/route';
import { PATCH as patchCheckpoint, DELETE as deleteCheckpoint } from './checkpoints/[id]/route';
import { prisma } from '@/lib/prisma';
import { playDay } from '@/lib/play/rules';
import { addDays, dayString, lighterBudget } from '@/lib/planner/schedule';
import { NO_PARAMS, createSkillTree, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const req = (url: string, method: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const timetable = async () =>
  (await getTimetable(req('/api/planner/timetable', 'GET'), NO_PARAMS)).json();
const save = (minutes: unknown) =>
  putTimetable(req('/api/planner/timetable', 'PUT', { minutes }), NO_PARAMS);
const tickBlock = (body: unknown) => tick(jsonRequest('/api/planner/sessions', body), NO_PARAMS);
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const today = () => playDay(new Date());
const flat = (m: number) => Array(7).fill(m);

async function learner() {
  const { first, second, third } = await createSkillTree();
  const user = await createUser();
  await prisma.userProfile.create({ data: { userId: user.id, studyMinutes: flat(60) } });
  signInAs(user);
  return { user, first, second, third };
}

describe('GET /api/planner/timetable', () => {
  it('needs a session', async () => {
    signOut();
    expect((await getTimetable(req('/api/planner/timetable', 'GET'), NO_PARAMS)).status).toBe(401);
  });

  it('builds the next two weeks from the plan, first skill first', async () => {
    const { first } = await learner();
    const body = await timetable();
    expect(body.today).toBe(dayString(today()));
    const todayRow = body.days.find((d: { day: string }) => d.day === body.today);
    expect(todayRow.sessions[0]).toMatchObject({
      nodeId: first.id,
      minutes: 60,
      status: 'PLANNED',
    });
    expect(body.assumed).toBe(false);
    expect(body.lighterToday).toBe(false);
  });

  it('marks a missed day and makes today lighter, telling the learner once', async () => {
    const { user, first } = await learner();
    await prisma.studySession.create({
      data: { userId: user.id, day: addDays(today(), -1), nodeId: first.id, minutes: 60 },
    });
    const body = await timetable();
    expect(body.lighterToday).toBe(true);
    expect(body.missedLastWeek).toBe(1);
    const todayRow = body.days.find((d: { day: string }) => d.day === body.today);
    expect(todayRow.sessions.reduce((a: number, s: { minutes: number }) => a + s.minutes, 0)).toBe(
      lighterBudget(60)
    );
    await timetable();
    expect(await prisma.notification.count({ where: { userId: user.id, kind: 'REMINDER' } })).toBe(
      1
    );
  });

  it('is not lighter when the last day had something done', async () => {
    const { user, first, second } = await learner();
    const yesterday = addDays(today(), -1);
    await prisma.studySession.createMany({
      data: [
        { userId: user.id, day: yesterday, nodeId: first.id, minutes: 30, status: 'DONE' },
        { userId: user.id, day: yesterday, nodeId: second.id, minutes: 30 },
      ],
    });
    expect((await timetable()).lighterToday).toBe(false);
  });

  it('does not duplicate blocks when read at the same moment twice', async () => {
    const { user } = await learner();
    await Promise.all([timetable(), timetable()]);
    const rows = await prisma.studySession.groupBy({
      by: ['day', 'nodeId'],
      where: { userId: user.id },
      _count: true,
    });
    expect(rows.every((r) => r._count === 1)).toBe(true);
  });
});

describe('PUT /api/planner/timetable', () => {
  it('saves weekday minutes and rebuilds', async () => {
    await learner();
    const res = await save([0, 0, 0, 0, 0, 0, 0]);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.days.every((d: { sessions: unknown[] }) => d.sessions.length === 0)).toBe(true);
  });

  it('goes back to weekly hours on an empty list', async () => {
    await learner();
    expect((await (await save([])).json()).assumed).toBe(true);
  });

  it('refuses bad shapes', async () => {
    await learner();
    expect((await save([60, 60, 60])).status).toBe(400);
    expect((await save(flat(61))).status).toBe(400);
    expect((await save(flat(615))).status).toBe(400);
  });
});

describe('POST /api/planner/sessions', () => {
  it('ticks today done and undoes it', async () => {
    const { user, first } = await learner();
    await timetable();
    const day = dayString(today());
    expect((await tickBlock({ day, nodeId: first.id, done: true })).status).toBe(200);
    expect(
      (
        await prisma.studySession.findFirst({
          where: { userId: user.id, nodeId: first.id, day: today() },
        })
      )?.status
    ).toBe('DONE');
    // A done block survives a rebuild.
    await timetable();
    expect(
      (
        await prisma.studySession.findFirst({
          where: { userId: user.id, nodeId: first.id, day: today() },
        })
      )?.status
    ).toBe('DONE');
    expect((await tickBlock({ day, nodeId: first.id, done: false })).status).toBe(200);
    expect(
      (
        await prisma.studySession.findFirst({
          where: { userId: user.id, nodeId: first.id, day: today() },
        })
      )?.status
    ).toBe('PLANNED');
  });

  it('refuses the future, a missing block and another learner block', async () => {
    const { first } = await learner();
    await timetable();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(
      (await tickBlock({ day: dayString(addDays(today(), 1)), nodeId: first.id, done: true }))
        .status
    ).toBe(400);
    expect((await tickBlock({ day: dayString(today()), nodeId: 'nope', done: true })).status).toBe(
      404
    );
    signInAs(await createUser());
    expect(
      (await tickBlock({ day: dayString(today()), nodeId: first.id, done: true })).status
    ).toBe(404);
  });

  it('lets a forgotten block from yesterday be ticked', async () => {
    const { user, first } = await learner();
    await prisma.studySession.create({
      data: {
        userId: user.id,
        day: addDays(today(), -1),
        nodeId: first.id,
        minutes: 60,
        status: 'MISSED',
      },
    });
    expect(
      (await tickBlock({ day: dayString(addDays(today(), -1)), nodeId: first.id, done: true }))
        .status
    ).toBe(200);
  });
});

describe('life planner', () => {
  it('returns periods up to graduation', async () => {
    const { user } = await learner();
    await prisma.user.update({ where: { id: user.id }, data: { year: 4 } });
    const life = await (await getLife(req('/api/planner/life', 'GET'), NO_PARAMS)).json();
    expect(life.assumedYear).toBe(false);
    expect(life.periods.map((p: { horizon: string }) => p.horizon)).toEqual([
      'WEEK',
      'MONTH',
      'HALF_YEAR',
      'YEAR',
    ]);
  });

  it('adds, ticks and deletes the learner own checkpoints, and no one else can', async () => {
    await learner();
    const add = await addCheckpoint(
      jsonRequest('/api/planner/checkpoints', {
        horizon: 'MONTH',
        day: dayString(today()),
        title: 'Mid-sem exams',
      }),
      NO_PARAMS
    );
    expect(add.status).toBe(201);
    const row = await prisma.lifeCheckpoint.findFirstOrThrow();
    expect(dayString(row.periodStart).endsWith('-01')).toBe(true);

    const life = await (
      await patchCheckpoint(
        req(`/api/planner/checkpoints/${row.id}`, 'PATCH', { done: true }),
        ctx(row.id)
      )
    ).json();
    const month = life.periods.find((p: { horizon: string }) => p.horizon === 'MONTH');
    expect(month.items.at(-1)).toMatchObject({ id: row.id, done: true, source: 'mine' });

    signInAs(await createUser());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(
      (
        await patchCheckpoint(
          req(`/api/planner/checkpoints/${row.id}`, 'PATCH', { done: false }),
          ctx(row.id)
        )
      ).status
    ).toBe(404);
    expect(
      (await deleteCheckpoint(req(`/api/planner/checkpoints/${row.id}`, 'DELETE'), ctx(row.id)))
        .status
    ).toBe(404);
  });

  it('refuses a bad checkpoint', async () => {
    await learner();
    const bad = (body: unknown) =>
      addCheckpoint(jsonRequest('/api/planner/checkpoints', body), NO_PARAMS);
    expect((await bad({ horizon: 'DECADE', day: '2026-12-01', title: 'x' })).status).toBe(400);
    expect((await bad({ horizon: 'WEEK', day: 'soon', title: 'x' })).status).toBe(400);
    expect((await bad({ horizon: 'WEEK', day: '2026-12-01', title: '' })).status).toBe(400);
  });
});

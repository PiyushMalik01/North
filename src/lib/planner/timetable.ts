/**
 * The study timetable on the server: repair, rebuild and read.
 *
 * Every read repairs first. Planned blocks on days that have passed become
 * MISSED; if the last study day before today was missed outright, today is a
 * lighter day. Then the planned blocks from today on are rebuilt from the
 * current plan, so a finished skill, a changed track or new hours show up at
 * once. DONE and MISSED rows are history and are never rebuilt.
 */
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { playDay } from '@/lib/play/rules';
import { loadPlan } from '@/lib/recommend/service';
import { DEFAULT_WEEKLY_HOURS } from '@/lib/recommend/plan';
import { notify } from '@/lib/notifications/service';
import {
  HORIZON_DAYS,
  STEP,
  addDays,
  buildSchedule,
  dayString,
  spreadWeekly,
  type PlanItem,
} from './schedule';

/** Days of history returned with the timetable. */
export const HISTORY_DAYS = 7;

export interface TimetableSession {
  id: string;
  nodeId: string;
  slug: string;
  name: string;
  minutes: number;
  status: 'PLANNED' | 'DONE' | 'MISSED';
  lighter: boolean;
}

export interface TimetableDay {
  day: string;
  sessions: TimetableSession[];
}

export interface Timetable {
  today: string;
  /** Minutes per weekday, Monday first, as used. */
  weekMinutes: number[];
  /** True when the learner has not set weekday minutes and they come from weekly hours. */
  assumed: boolean;
  /** True when weekly hours were not set either, so the default was used. */
  assumedHours: boolean;
  lighterToday: boolean;
  /** Missed blocks in the last `HISTORY_DAYS` days before today. */
  missedLastWeek: number;
  /** Done blocks in the last `HISTORY_DAYS` days, today included. */
  doneLastWeek: number;
  /** The last `HISTORY_DAYS` days, then today and the days ahead. */
  days: TimetableDay[];
  /** Skills left in the plan. */
  skillsLeft: number;
}

/** Serialise all timetable writes of one learner. */
async function lockPlanner(tx: Prisma.TransactionClient, userId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`planner:${userId}`}))`;
}

async function readWeekMinutes(userId: string) {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { studyMinutes: true, weeklyHours: true },
  });
  if (profile?.studyMinutes?.length === 7) {
    return { weekMinutes: profile.studyMinutes, assumed: false, assumedHours: false };
  }
  const hours = profile?.weeklyHours ?? null;
  return {
    weekMinutes: spreadWeekly(hours ?? DEFAULT_WEEKLY_HOURS),
    assumed: true,
    assumedHours: hours === null,
  };
}

export async function readTimetable(userId: string, now = new Date()): Promise<Timetable> {
  const today = playDay(now);
  const [plan, week] = await Promise.all([loadPlan(userId), readWeekMinutes(userId)]);
  const planNodes = plan.buckets.flatMap((b) => b.nodes);

  const lighterToday = await prisma.$transaction(async (tx) => {
    await lockPlanner(tx, userId);
    await tx.studySession.updateMany({
      where: { userId, status: 'PLANNED', day: { lt: today } },
      data: { status: 'MISSED' },
    });

    const lastDay = await tx.studySession.findFirst({
      where: { userId, day: { lt: today } },
      orderBy: { day: 'desc' },
      select: { day: true },
    });
    let lighter = false;
    if (lastDay) {
      const statuses = await tx.studySession.groupBy({
        by: ['status'],
        where: { userId, day: lastDay.day },
        _count: true,
      });
      lighter =
        statuses.some((s) => s.status === 'MISSED') && !statuses.some((s) => s.status === 'DONE');
    }

    const [doneByNode, doneToday] = await Promise.all([
      tx.studySession.groupBy({
        by: ['nodeId'],
        where: { userId, status: 'DONE' },
        _sum: { minutes: true },
      }),
      tx.studySession.findMany({
        where: { userId, day: today, status: { in: ['DONE', 'MISSED'] } },
        select: { nodeId: true, minutes: true, status: true },
      }),
    ]);
    const studied = new Map(doneByNode.map((d) => [d.nodeId, d._sum.minutes ?? 0]));
    // shortcut: done minutes are taken off the plan's hours, which also shrink as lessons are ticked, so a learner who does both is scheduled a little less than the plan says. Upgrade: record lessons per session.
    const items: PlanItem[] = planNodes.map((n) => ({
      nodeId: n.nodeId,
      slug: n.slug,
      name: n.name,
      minutesLeft: Math.max(STEP, Math.round(n.hoursLeft * 60) - (studied.get(n.nodeId) ?? 0)),
    }));

    await tx.studySession.deleteMany({ where: { userId, status: 'PLANNED', day: { gte: today } } });
    const blocks = buildSchedule({
      items,
      weekMinutes: week.weekMinutes,
      start: today,
      days: HORIZON_DAYS,
      lighterFirstDay: lighter,
      usedFirstDay: doneToday.filter((d) => d.status === 'DONE').reduce((a, d) => a + d.minutes, 0),
      doneFirstDay: new Set(doneToday.map((d) => d.nodeId)),
    });
    if (blocks.length > 0) {
      await tx.studySession.createMany({
        data: blocks.map((b) => ({ userId, ...b, day: new Date(`${b.day}T00:00:00.000Z`) })),
        skipDuplicates: true,
      });
    }
    return lighter && blocks.some((b) => b.day === dayString(today));
  });

  if (lighterToday) {
    await notify(userId, {
      kind: 'REMINDER',
      title: 'A lighter day today',
      body: 'Yesterday slipped, so today asks for a bit less. The rest of your plan moved along with it.',
      link: '/chart/timetable',
      key: `planner:lighter:${dayString(today)}`,
    });
  }

  return assemble(userId, today, week, lighterToday, planNodes.length);
}

async function assemble(
  userId: string,
  today: Date,
  week: Awaited<ReturnType<typeof readWeekMinutes>>,
  lighterToday: boolean,
  skillsLeft: number
): Promise<Timetable> {
  const from = addDays(today, -HISTORY_DAYS);
  const rows = await prisma.studySession.findMany({
    where: { userId, day: { gte: from, lt: addDays(today, HORIZON_DAYS) } },
    orderBy: [{ day: 'asc' }, { order: 'asc' }],
    include: { node: { select: { slug: true, name: true } } },
  });

  const byDay = new Map<string, TimetableSession[]>();
  for (let d = -HISTORY_DAYS; d < HORIZON_DAYS; d++) byDay.set(dayString(addDays(today, d)), []);
  let missedLastWeek = 0;
  let doneLastWeek = 0;
  for (const r of rows) {
    const key = dayString(r.day);
    byDay.get(key)?.push({
      id: r.id,
      nodeId: r.nodeId,
      slug: r.node.slug,
      name: r.node.name,
      minutes: r.minutes,
      status: r.status,
      lighter: r.lighter,
    });
    if (r.day < today && r.status === 'MISSED') missedLastWeek += 1;
    if (r.day >= addDays(today, -(HISTORY_DAYS - 1)) && r.status === 'DONE') doneLastWeek += 1;
  }

  return {
    today: dayString(today),
    weekMinutes: week.weekMinutes,
    assumed: week.assumed,
    assumedHours: week.assumedHours,
    lighterToday,
    missedLastWeek,
    doneLastWeek,
    days: [...byDay].map(([day, sessions]) => ({ day, sessions })),
    skillsLeft,
  };
}

/** Save weekday minutes (Monday first), or clear them with an empty list. */
export async function saveWeekMinutes(userId: string, minutes: number[]): Promise<void> {
  await prisma.userProfile.upsert({
    where: { userId },
    create: { userId, studyMinutes: minutes },
    update: { studyMinutes: minutes },
  });
}

/** How far back a learner may tick a block they forgot to tick. */
export const TICK_BACK_DAYS = 6;

/**
 * Tick one block done, or undo it. Only today and the last `TICK_BACK_DAYS`
 * days; a future block cannot be done yet. Returns false when there is no
 * such block.
 */
export async function markSession(
  userId: string,
  day: string,
  nodeId: string,
  done: boolean,
  now = new Date()
): Promise<'ok' | 'missing' | 'out-of-range'> {
  const today = playDay(now);
  const target = new Date(`${day}T00:00:00.000Z`);
  if (target > today || target < addDays(today, -TICK_BACK_DAYS)) return 'out-of-range';
  const undo = target < today ? 'MISSED' : 'PLANNED';
  return prisma.$transaction(async (tx) => {
    await lockPlanner(tx, userId);
    const { count } = await tx.studySession.updateMany({
      where: { userId, day: target, nodeId, status: done ? { in: ['PLANNED', 'MISSED'] } : 'DONE' },
      data: { status: done ? 'DONE' : undo },
    });
    if (count > 0) return 'ok';
    const exists = await tx.studySession.count({ where: { userId, day: target, nodeId } });
    return exists > 0 ? 'ok' : 'missing';
  });
}

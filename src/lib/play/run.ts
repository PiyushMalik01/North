import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ROUTES } from '@/constants';
import { loadRecommendations } from '@/lib/recommend/service';
import { readableTrees } from '@/lib/skills/access';
import { periodBounds } from '@/lib/quests/rules';
import { dayKey, playDay } from '@/lib/play/rules';

export type RunStepId = 'echoes' | 'lesson' | 'code' | 'explain';
export type RunStepState = 'todo' | 'done' | 'skipped';

/** What one learner did on one IST day, as plain facts. */
export interface RunSignals {
  echoDue: boolean;
  echoAnswered: boolean;
  materialDone: boolean;
  checkpointDone: boolean;
  codePassed: boolean;
  explained: boolean;
  /** Where the next lesson is, or null when there is nothing to recommend. */
  lessonHref: string | null;
}

export interface RunStep {
  id: RunStepId;
  state: RunStepState;
  href: string;
}

export interface Run {
  steps: RunStep[];
  done: boolean;
  next: RunStepId | null;
}

export interface RunDTO extends Run {
  day: string;
  runsThisWeek: number;
}

/**
 * A run is done when this many of its four steps are done. `skipped` is only a display state for today and never counts.
 * shortcut: a learner with no lessons left and nothing due cannot finish a run; revisit if that learner exists.
 */
export const RUN_STEPS_NEEDED = 3;

/** The run pays no XP of its own: every step already pays through its own feature. */
export function runOf(s: RunSignals): Run {
  const steps: RunStep[] = [
    {
      id: 'echoes',
      state: s.echoAnswered ? 'done' : s.echoDue ? 'todo' : 'skipped',
      href: ROUTES.SPARK,
    },
    {
      id: 'lesson',
      state: s.materialDone && s.checkpointDone ? 'done' : s.lessonHref ? 'todo' : 'skipped',
      href: s.lessonHref ?? ROUTES.SKILLS,
    },
    { id: 'code', state: s.codePassed ? 'done' : 'todo', href: ROUTES.PROVE_CODE },
    { id: 'explain', state: s.explained ? 'done' : 'todo', href: s.lessonHref ?? ROUTES.SKILLS },
  ];
  const open = steps.find((x) => x.state === 'todo');
  return { steps, done: steps.filter((x) => x.state === 'done').length >= RUN_STEPS_NEEDED, next: open?.id ?? null };
}

type Source = 'echo' | 'material' | 'checkpoint' | 'explain' | 'code';
type Db = Prisma.TransactionClient | PrismaClient;

/**
 * One UNION query: every row of the learner's IST week that ticks a step, as `source:day` keys.
 * Sunday relight cards were not due, so they do not tick echoes.
 */
async function weekSeen(db: Db, userId: string, now: Date): Promise<Set<string>> {
  const { start, end } = periodBounds('weekly', now);
  const rows = await db.$queryRaw<{ src: Source; d: string }[]>`
    SELECT 'echo' AS src, to_char(("answeredAt" + interval '5 hours 30 minutes')::date, 'YYYY-MM-DD') AS d
      FROM "PlayPrompt"
      WHERE "userId" = ${userId} AND kind = 'ECHO' AND "answeredAt" >= ${start} AND "answeredAt" < ${end}
        AND answer->>'relight' IS DISTINCT FROM 'true'
    UNION SELECT 'material', to_char(("completedAt" + interval '5 hours 30 minutes')::date, 'YYYY-MM-DD')
      FROM "UserMaterialProgress"
      WHERE "userId" = ${userId} AND "completedAt" >= ${start} AND "completedAt" < ${end}
    UNION SELECT CASE WHEN action = 'lesson.checkpoint' THEN 'checkpoint' ELSE 'explain' END,
        to_char(("createdAt" + interval '5 hours 30 minutes')::date, 'YYYY-MM-DD')
      FROM "ActivityLog"
      WHERE "userId" = ${userId} AND action IN ('lesson.checkpoint', 'lesson.explain', 'lesson.explain.ai')
        AND "createdAt" >= ${start} AND "createdAt" < ${end}
    UNION SELECT 'code', to_char(("createdAt" + interval '5 hours 30 minutes')::date, 'YYYY-MM-DD')
      FROM "CodeSubmission"
      WHERE "userId" = ${userId} AND passed = true AND "createdAt" >= ${start} AND "createdAt" < ${end}`;
  return new Set(rows.map((r) => `${r.src}:${r.d}`));
}

/** Days of this IST week, up to today, on which enough steps were done. Same rule for every day. */
function daysDone(seen: ReadonlySet<string>, now: Date): number {
  const today = dayKey(playDay(now));
  const monday = playDay(periodBounds('weekly', now).start!).getTime();
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayKey(new Date(monday + i * 86_400_000));
    if (d > today) break;
    const steps = [
      seen.has(`echo:${d}`),
      seen.has(`material:${d}`) && seen.has(`checkpoint:${d}`),
      seen.has(`code:${d}`),
      seen.has(`explain:${d}`),
    ];
    if (steps.filter(Boolean).length >= RUN_STEPS_NEEDED) n++;
  }
  return n;
}

/** How many days of this IST week finished a run. One query, on the client it is given. */
export async function runDays(db: Db, userId: string, now = new Date()): Promise<number> {
  return daysDone(await weekSeen(db, userId, now), now);
}

/**
 * Today's run plus the week's count. Three reads: the week's rows, the echoes due now,
 * and the dashboard's own recommender for the lesson link.
 */
export async function readRun(userId: string, now = new Date()): Promise<RunDTO> {
  const [seen, due, rec] = await Promise.all([
    weekSeen(prisma, userId, now),
    // shortcut: no syncMemory, so a node passed but not yet seen by the play home is not due here; upgrade if a skipped echo step misleads.
    readableTrees(userId).then((tree) =>
      prisma.nodeMemory.count({ where: { userId, dueAt: { lte: now }, skill: { tree } } })
    ),
    loadRecommendations(userId, 1),
  ]);
  const d = dayKey(playDay(now));
  const run = runOf({
    echoDue: due > 0,
    echoAnswered: seen.has(`echo:${d}`),
    materialDone: seen.has(`material:${d}`),
    checkpointDone: seen.has(`checkpoint:${d}`),
    codePassed: seen.has(`code:${d}`),
    explained: seen.has(`explain:${d}`),
    lessonHref: rec.recommendations[0] ? `${ROUTES.SKILLS}/${rec.recommendations[0].slug}` : null,
  });
  return { day: d, ...run, runsThisWeek: daysDone(seen, now) };
}

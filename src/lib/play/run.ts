import { prisma } from '@/lib/prisma';
import { ROUTES } from '@/constants';
import { loadRecommendations } from '@/lib/recommend/service';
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

/** The run pays no XP of its own: every step already pays through its own feature. */
export function runOf(s: RunSignals): Run {
  const steps: RunStep[] = [
    {
      id: 'echoes',
      state: s.echoDue ? 'todo' : s.echoAnswered ? 'done' : 'skipped',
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
  const doneCount = steps.filter((x) => x.state === 'done').length;
  const open = steps.find((x) => x.state === 'todo');
  return { steps, done: !open && doneCount >= 2, next: open?.id ?? null };
}

type Source = 'echo' | 'material' | 'checkpoint' | 'explain' | 'code';

/**
 * Today's run plus how many days of this IST week finished one.
 * Two queries: one UNION of every learner row of the week by IST day and source,
 * and the count of echoes due now. The recommendation is the dashboard's own reader.
 */
export async function readRun(userId: string, now = new Date()): Promise<RunDTO> {
  const { start, end } = periodBounds('weekly', now);
  const [rows, due, rec] = await Promise.all([
    prisma.$queryRaw<{ src: Source; d: string }[]>`
      SELECT 'echo' AS src, to_char(("answeredAt" + interval '5 hours 30 minutes')::date, 'YYYY-MM-DD') AS d
        FROM "PlayPrompt"
        WHERE "userId" = ${userId} AND kind = 'ECHO' AND "answeredAt" >= ${start} AND "answeredAt" < ${end}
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
        WHERE "userId" = ${userId} AND passed = true AND "createdAt" >= ${start} AND "createdAt" < ${end}`,
    // shortcut: no syncMemory, so a node passed but not yet seen by the play home is not due here; upgrade if a skipped echo step misleads.
    prisma.nodeMemory.count({ where: { userId, dueAt: { lte: now } } }),
    loadRecommendations(userId, 1),
  ]);

  const seen = new Set(rows.map((r) => `${r.src}:${r.d}`));
  // shortcut: a past day cannot say whether an echo was due, nor whether a lesson could be recommended; use the answered echo and today's recommendation.
  const lessonHref = rec.recommendations[0] ? `${ROUTES.SKILLS}/${rec.recommendations[0].slug}` : null;
  const signals = (d: string, echoDue: boolean): RunSignals => ({
    echoDue,
    echoAnswered: seen.has(`echo:${d}`),
    materialDone: seen.has(`material:${d}`),
    checkpointDone: seen.has(`checkpoint:${d}`),
    codePassed: seen.has(`code:${d}`),
    explained: seen.has(`explain:${d}`),
    lessonHref,
  });

  const today = dayKey(playDay(now));
  const run = runOf(signals(today, due > 0));
  const monday = playDay(start!).getTime();
  let runsThisWeek = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayKey(new Date(monday + i * 86_400_000));
    if (d > today) break;
    if (d === today ? run.done : runOf(signals(d, false)).done) runsThisWeek++;
  }
  return { day: today, ...run, runsThisWeek };
}

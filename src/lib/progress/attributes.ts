import { prisma } from '@/lib/prisma';
import { deriveProfile } from '@/lib/onboarding/derive';
import { playDayStart } from '@/lib/play/rules';
import { displayStreak, type AttributeKey, type Attributes } from '@/lib/progress/shared';

/**
 * Product defaults for the five profile attributes, in one block so they are easy to retune.
 * Each axis moves from its base towards its signal score as evidence grows, and is
 * fully on the signal at FULL pieces of evidence.
 */
export const FULL: Record<AttributeKey, number> = {
  depth: 10,
  execution: 8,
  consistency: 28,
  collaboration: 10,
  clarity: 6,
};
const DEPTH_TEST_WEIGHT = 0.6; // share of depth from skill tests, the rest from echoes
const ECHO_WINDOW = 30; // last answered ECHO prompts that count
const EXECUTION_SECTION_WEIGHT = 0.5; // share of execution from graded coding sections
const CHALLENGE_STEP = 10; // points per distinct passed challenge, above a neutral 50
const NEUTRAL = 50;
const WINDOW_DAYS = 28; // consistency looks at this many IST days
const STREAK_BONUS_MAX = 10; // points a long streak adds to consistency
const SOCIAL_POINT = 2; // collaboration points per social point
const AWARD_POINT = 8; // ... per award received
const HUB_POINT = 10; // ... per study hub joined
const EXPLAIN_POINT = 5; // clarity points per Say it straight marked got it
const CLEAR_POINT = 5; // ... per CLEAR award received

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export interface AxisSignal {
  /** 0 to 100. */
  score: number;
  /** How many real events back the score. */
  evidence: number;
}
export type Signals = Record<AttributeKey, AxisSignal>;

const AXES = Object.keys(FULL) as AttributeKey[];

/** Pure: move each axis from `base` towards its signal by how much evidence there is. */
export function blendAttributes(base: Attributes, signals: Signals): Attributes {
  const out = { ...base };
  for (const k of AXES) {
    const { score, evidence } = signals[k];
    const weight = Math.min(1, Math.max(0, evidence) / FULL[k]);
    out[k] = Math.round(clamp(base[k] + (clamp(score) - base[k]) * weight));
  }
  return out;
}

/** What the signals query returns. A null mean is "no such rows". */
export interface SignalRow {
  passedTests: number;
  testMean: number | null;
  echoes: number;
  echoCorrect: number;
  codingSections: number;
  codingPassed: number;
  challenges: number;
  activeDays: number;
  historyDays: number;
  socialPoints: number;
  awards: number;
  hubs: number;
  reasoningSections: number;
  reasoningMean: number | null;
  explained: number;
  clearAwards: number;
}

/** Pure: raw counts to a score and evidence per axis. */
export function signalsFromRow(r: SignalRow, streak: number): Signals {
  const echoScore = r.echoes ? (100 * r.echoCorrect) / r.echoes : null;
  const testScore = r.passedTests ? r.testMean : null;
  const depth =
    testScore !== null && echoScore !== null
      ? DEPTH_TEST_WEIGHT * testScore + (1 - DEPTH_TEST_WEIGHT) * echoScore
      : (testScore ?? echoScore ?? NEUTRAL);

  const challengeScore = NEUTRAL + Math.min(NEUTRAL, r.challenges * CHALLENGE_STEP);
  const sectionScore = (100 * r.codingPassed) / Math.max(1, r.codingSections);
  const execution = r.codingSections
    ? EXECUTION_SECTION_WEIGHT * sectionScore + (1 - EXECUTION_SECTION_WEIGHT) * challengeScore
    : challengeScore;

  return {
    depth: { score: depth, evidence: r.passedTests + r.echoes },
    execution: { score: execution, evidence: r.codingSections + r.challenges },
    consistency: {
      // Onboarding's own streak day is not activity: the bonus needs a real active day.
      score:
        (100 * r.activeDays) / WINDOW_DAYS +
        (r.activeDays ? Math.min(STREAK_BONUS_MAX, Math.max(0, streak)) : 0),
      evidence: Math.min(WINDOW_DAYS, r.historyDays),
    },
    collaboration: {
      // Starts neutral so a first award cannot pull the axis down; negative points can.
      score: NEUTRAL + SOCIAL_POINT * r.socialPoints + AWARD_POINT * r.awards + HUB_POINT * r.hubs,
      evidence: Math.abs(r.socialPoints) + r.awards + r.hubs,
    },
    clarity: {
      score:
        (r.reasoningMean ?? NEUTRAL) + EXPLAIN_POINT * r.explained + CLEAR_POINT * r.clearAwards,
      evidence: r.reasoningSections + r.explained + r.clearAwards,
    },
  };
}

type RawSignals = { [K in keyof SignalRow]: number | null };

/** One query for every signal: each part is an aggregate over one learner's indexed rows. */
async function readSignals(userId: string, now: Date): Promise<SignalRow> {
  const [row] = await prisma.$queryRaw<RawSignals[]>`
    WITH t AS (SELECT ((${now}::timestamptz AT TIME ZONE 'UTC') + interval '5 hours 30 minutes')::date AS today)
    SELECT
      tests."passedTests", tests."testMean",
      echo.echoes, echo."echoCorrect",
      coding."codingSections", coding."codingPassed",
      challenges.challenges,
      act."activeDays", act."historyDays",
      u."socialPoints",
      awards.awards, awards."clearAwards",
      hubs.hubs,
      reasoning."reasoningSections", reasoning."reasoningMean",
      expl.explained
    FROM t,
      (SELECT "socialPoints" FROM "User" WHERE id = ${userId}) u,
      (SELECT count(*)::int AS "passedTests",
              avg(100.0 * r.score / NULLIF(r."maxScore", 0))::float AS "testMean"
         FROM "AssessmentResult" r JOIN "Assessment" a ON a.id = r."assessmentId"
        WHERE r."userId" = ${userId} AND r.passed AND a.type = 'SKILL') tests,
      (SELECT count(*)::int AS echoes, count(*) FILTER (WHERE correct)::int AS "echoCorrect"
         FROM (SELECT correct FROM "PlayPrompt"
                WHERE "userId" = ${userId} AND kind = 'ECHO' AND "answeredAt" IS NOT NULL
                ORDER BY "answeredAt" DESC LIMIT ${ECHO_WINDOW}::int) e) echo,
      (SELECT count(*)::int AS "codingSections",
              count(*) FILTER (WHERE s.score = s."maxScore")::int AS "codingPassed"
         FROM "AttemptSection" s JOIN "AssessmentAttempt" a ON a.id = s."attemptId"
          JOIN "Assessment" asm ON asm.id = a."assessmentId" AND asm.type = 'SKILL'
        WHERE a."userId" = ${userId} AND a.status = 'GRADED' AND s.kind = 'CODING' AND s."maxScore" > 0) coding,
      (SELECT count(DISTINCT "challengeId")::int AS challenges
         FROM "CodeSubmission" WHERE "userId" = ${userId} AND passed) challenges,
      LATERAL (SELECT count(DISTINCT (l."createdAt" + interval '5 hours 30 minutes')::date)
                FILTER (WHERE (l."createdAt" + interval '5 hours 30 minutes')::date > t.today - ${WINDOW_DAYS}::int
                          AND (l."createdAt" + interval '5 hours 30 minutes')::date <= t.today)::int AS "activeDays",
              coalesce(t.today - min((l."createdAt" + interval '5 hours 30 minutes')::date) + 1, 0)::int AS "historyDays"
         FROM "ActivityLog" l
         WHERE l."userId" = ${userId} AND l."xpEarned" > 0 AND l.action <> 'onboarding.completed') act,
      (SELECT count(*)::int AS awards, count(*) FILTER (WHERE kind = 'CLEAR')::int AS "clearAwards"
         FROM "Award" WHERE "receiverId" = ${userId}) awards,
      (SELECT count(*)::int AS hubs
         FROM "ThreadParticipant" p JOIN "Thread" th ON th.id = p."threadId"
        WHERE p."userId" = ${userId} AND th.type = 'GROUP') hubs,
      (SELECT count(*)::int AS "reasoningSections",
              avg(100.0 * s.score / s."maxScore")::float AS "reasoningMean"
         FROM "AttemptSection" s JOIN "AssessmentAttempt" a ON a.id = s."attemptId"
          JOIN "Assessment" asm ON asm.id = a."assessmentId" AND asm.type = 'SKILL'
        WHERE a."userId" = ${userId} AND a.status = 'GRADED' AND s.kind = 'REASONING'
          AND s.score IS NOT NULL AND s."maxScore" > 0) reasoning,
      (SELECT count(*)::int AS explained FROM "LessonExplanation"
        WHERE "userId" = ${userId} AND "gotIt") expl`;
  const n = (v: number | null) => v ?? 0;
  return {
    passedTests: n(row.passedTests),
    testMean: row.testMean,
    echoes: n(row.echoes),
    echoCorrect: n(row.echoCorrect),
    codingSections: n(row.codingSections),
    codingPassed: n(row.codingPassed),
    challenges: n(row.challenges),
    activeDays: n(row.activeDays),
    historyDays: n(row.historyDays),
    socialPoints: n(row.socialPoints),
    awards: n(row.awards),
    hubs: n(row.hubs),
    reasoningSections: n(row.reasoningSections),
    reasoningMean: row.reasoningMean,
    explained: n(row.explained),
    clearAwards: n(row.clearAwards),
  };
}

/**
 * The base is recomputed from the onboarding answers kept on the profile (the sliders), never read
 * from the attribute columns, so refreshing every day cannot drift. Unanswered stays neutral.
 */
function onboardingBase(p: { theoryVsHandsOn: number; sprintVsMarathon: number }): Attributes {
  const { depth, execution, consistency, collaboration, clarity } = deriveProfile(
    {
      buildStyle: p.theoryVsHandsOn === 80 ? 'ship' : p.theoryVsHandsOn === 35 ? 'deep' : null,
      learnStyle: null,
      goalLean: null,
      pace: p.sprintVsMarathon === 80 ? 'intense' : p.sprintVsMarathon === 30 ? 'measured' : null,
      interests: [],
    },
    ''
  );
  return { depth, execution, consistency, collaboration, clarity };
}

/**
 * Recompute and store the five attributes, at most once per IST play day (or always with `force`).
 * One conditional update decides the winner of two simultaneous calls. It takes no learner lock and
 * never throws: a failure here must not fail a read or a grading.
 */
export async function refreshAttributes(
  userId: string,
  now: Date,
  options: { force?: boolean } = {}
): Promise<void> {
  try {
    const dayStart = playDayStart(now);
    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: {
        onboardingCompleted: true,
        attributesAt: true,
        dayStreak: true,
        streakFreezes: true,
        lastActiveDate: true,
        theoryVsHandsOn: true,
        sprintVsMarathon: true,
      },
    });
    if (!profile?.onboardingCompleted) return;
    if (!options.force && profile.attributesAt && profile.attributesAt >= dayStart) return;

    const values = blendAttributes(
      onboardingBase(profile),
      signalsFromRow(
        await readSignals(userId, now),
        // The streak a screen shows, so a lapsed streak adds no bonus.
        displayStreak(
          { streak: profile.dayStreak, freezes: profile.streakFreezes, lastActive: profile.lastActiveDate },
          now
        )
      )
    );
    await prisma.userProfile.updateMany({
      where: {
        userId,
        onboardingCompleted: true,
        // A late write from an older read is refused: `attributesAt` is when the signals were read.
        OR: [
          { attributesAt: null },
          options.force ? { attributesAt: { lte: now } } : { attributesAt: { lt: dayStart } },
        ],
      },
      data: { ...values, attributesAt: now },
    });
  } catch (err) {
    // Name and message only: a database error can carry stored text.
    const why = err instanceof Error ? `${err.name}: ${err.message}` : 'unknown error';
    console.error('[progress:attributes]', why);
  }
}

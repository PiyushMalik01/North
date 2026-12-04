import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { lockUser } from '@/lib/progress/service';
import { refreshAttributes } from '@/lib/progress/attributes';
import { assertUnlocked } from '@/lib/skills/service';
import { DEFAULT_SECTIONS, isSitting } from '@/lib/assessments/defaults';
import {
  dealtChallenge,
  drawChallenge,
  gradeCode,
  starterFor,
  verdictOf,
} from '@/lib/assessments/coding';
import { gradeAttempt, reviewSection } from '@/lib/assessments/grading';
import { RESUME_WINDOW_MS, resolveNode } from '@/lib/assessments/node';
import { loadOwned, readAttempt, servedQuestions } from '@/lib/assessments/read';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { countCorrect, isLate, pastDeadline, shuffle } from '@/lib/assessments/scoring';
import { TIME_UP, closeExpired, settleIfExpired } from '@/lib/assessments/clock';
import type { CodingSectionBody, SectionBody } from '@/lib/assessments/schemas';
import type { AttemptDTO, CodeVerdict, OpenedSection, SectionKind } from '@/lib/assessments/types';
import { getChallengePublic } from '@/lib/grader';
import { recordSubmission, similaritySignal, type SimilaritySignal } from '@/lib/grader/submission';

type Tx = Prisma.TransactionClient;

/** At or above this the AI's mark stands; below it the answer waits for a person. */
const AI_REVIEW_CONFIDENCE = 0.7;

/** The node's test, created with the defaults the seeder uses when an admin-made node has none. */
async function ensureAssessment(
  tx: Tx,
  node: { id: string; name: string; difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' }
): Promise<string> {
  const id = `skill:${node.id}`;
  await tx.assessment.createMany({
    data: [
      {
        id,
        type: 'SKILL',
        title: node.name,
        description: `Prove ${node.name}: a quiz, rapid fire and a written reasoning task.`,
        skillId: node.id,
        difficulty: node.difficulty,
        points: 100,
      },
    ],
    skipDuplicates: true,
  });
  await tx.assessmentSection.createMany({
    data: DEFAULT_SECTIONS.map((s) => ({ ...s, assessmentId: id })),
    skipDuplicates: true,
  });
  return id;
}

/** Begin a test, or hand back the one the learner already has running. */
export async function startAttempt(userId: string, ref: string): Promise<AttemptDTO> {
  const found = await resolveNode(userId, ref);
  const attemptId = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await assertUnlocked(tx, userId, found);
    const node = await tx.skillNode.findUniqueOrThrow({
      where: { id: found.id },
      select: {
        id: true,
        slug: true,
        name: true,
        difficulty: true,
        tree: { select: { slug: true } },
      },
    });
    const assessmentId = await ensureAssessment(tx, node);

    const running = await tx.assessmentAttempt.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS',
        startedAt: { gt: new Date(Date.now() - RESUME_WINDOW_MS) },
      },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
    });
    if (running) return running.id;

    const specs = await tx.assessmentSection.findMany({
      where: { assessmentId },
      orderBy: { sortOrder: 'asc' },
    });

    const sections: Prisma.AttemptSectionCreateWithoutAttemptInput[] = [];
    for (const spec of specs) {
      if (spec.kind === 'CODING') {
        // Fixed for the attempt, like the drawn questions: no runner or no challenge means no section.
        const challenge = drawChallenge({ slug: node.slug, treeSlug: node.tree.slug });
        if (challenge) {
          sections.push({
            kind: 'CODING',
            questionIds: [challenge.id],
            maxScore: challenge.tests.length,
          });
        }
        continue;
      }
      const pool = await tx.question.findMany({
        // Practice questions are served in play before a pass, so a test never draws them.
        where: { skillId: node.id, kind: spec.kind, retiredAt: null, practice: false },
        select: { id: true },
      });
      if (pool.length < spec.questionCount) {
        throw conflict('This skill test is not ready yet: it needs more questions.');
      }
      sections.push({
        kind: spec.kind,
        questionIds: shuffle(pool.map((q) => q.id)).slice(0, spec.questionCount),
        maxScore: spec.kind === 'REASONING' ? 100 : spec.questionCount,
      });
    }
    if (sections.length === 0) throw conflict('This skill has no test yet.');
    const created = await tx.assessmentAttempt.create({
      data: { userId, assessmentId, sections: { create: sections } },
      select: { id: true },
    });
    return created.id;
  });
  return readAttempt(userId, attemptId);
}

/** An attempt that can no longer be resumed can no longer be sat either. A timed one ends at its deadline. */
function assertNotExpired(attempt: { startedAt: Date; deadlineAt: Date | null }, at: Date): void {
  if (attempt.deadlineAt) {
    if (pastDeadline(attempt.deadlineAt, at)) throw conflict(TIME_UP);
  } else if (attempt.startedAt.getTime() <= at.getTime() - RESUME_WINDOW_MS) {
    throw conflict('This attempt has expired. Start a new one.');
  }
}

/** The section a learner may still sit, or the reason they may not. */
function sittable(
  attempt: Awaited<ReturnType<typeof loadOwned>>,
  kind: SectionKind,
  at = new Date()
) {
  if (attempt.status !== 'IN_PROGRESS') throw conflict('This attempt is already finished.');
  assertNotExpired(attempt, at);
  const section = attempt.sections.find((s) => s.kind === kind);
  if (!section) throw notFound('Section not found');
  if (section.submittedAt) throw conflict('This section has already been submitted.');
  return section;
}

/** Open a section: the clock starts the first time only. */
export async function openSection(
  userId: string,
  attemptId: string,
  kind: SectionKind
): Promise<OpenedSection> {
  await settleIfExpired(userId, attemptId);
  const attempt = await loadOwned(prisma, userId, attemptId);
  const section = sittable(attempt, kind);

  await prisma.attemptSection.updateMany({
    // Never stamp a section that a close or a hand-in finished in the meantime.
    where: { id: section.id, startedAt: null, submittedAt: null, attempt: { status: 'IN_PROGRESS' } },
    data: { startedAt: new Date() },
  });
  const { startedAt } = await prisma.attemptSection.findUniqueOrThrow({
    where: { id: section.id },
    select: { startedAt: true },
  });
  return {
    kind: kind as SectionKind,
    startedAt: startedAt!.toISOString(),
    now: new Date().toISOString(),
    timeLimitSec: attempt.assessment.sections.find((s) => s.kind === kind)?.timeLimitSec ?? null,
    questions: kind === 'CODING' ? [] : await servedQuestions(prisma, section.questionIds),
    ...(kind === 'CODING'
      ? { challenge: getChallengePublic(dealtChallenge(section).id) ?? undefined }
      : {}),
    ...(isSitting(attempt.assessment.type)
      ? {
          deadlineAt: attempt.deadlineAt?.toISOString() ?? null,
          ...(kind === 'CODING'
            ? {}
            : {
                saved: Array.isArray(section.answers) ? (section.answers as (number | null)[]) : [],
              }),
        }
      : {}),
  };
}

/**
 * Autosave a timed attempt's choices for an open section, ungraded. The lazy
 * close grades what is saved here if the clock runs out. An untimed test has no
 * close to feed, so it has nothing to save: 409.
 */
export async function saveSection(
  userId: string,
  attemptId: string,
  kind: SectionKind,
  answers: (number | null)[]
): Promise<{ savedAt: string; deadlineAt: string; now: string }> {
  const arrived = new Date();
  const deadline = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const attempt = await loadOwned(tx, userId, attemptId);
    if (!attempt.deadlineAt) throw conflict('Only a timed attempt saves answers as you go.');
    if (await closeExpired(tx, attemptId, arrived)) return null;
    const section = sittable(attempt, kind, arrived);
    if (!section.startedAt) throw conflict('Open the section before saving it.');
    if (section.kind === 'CODING') throw badRequest('Code is not saved; submit it.');
    if (answers.length !== section.questionIds.length) {
      throw badRequest('Send one answer for each question, in order.');
    }
    await tx.attemptSection.update({ where: { id: section.id }, data: { answers } });
    return attempt.deadlineAt;
  });
  // After the commit, so the close above is kept.
  if (!deadline) throw conflict(TIME_UP);
  return {
    savedAt: arrived.toISOString(),
    deadlineAt: deadline.toISOString(),
    now: new Date().toISOString(),
  };
}

/** Try code against the sample tests only. Stores nothing and leaves the section open. */
export async function runCode(
  userId: string,
  attemptId: string,
  body: Extract<CodingSectionBody, { action: 'run' }>
): Promise<CodeVerdict> {
  await settleIfExpired(userId, attemptId);
  const section = sittable(await loadOwned(prisma, userId, attemptId), 'CODING');
  if (!section.startedAt) throw conflict('Open the section before running code.');
  const challenge = dealtChallenge(section);
  starterFor(challenge, body.language);
  const samples = { ...challenge, tests: challenge.tests.filter((t) => t.sample) };
  return verdictOf(await gradeCode(body.source, body.language, samples));
}

/** Grade a final coding answer before any lock or write: the runner must not hold a transaction open. */
async function gradeSubmission(
  userId: string,
  attemptId: string,
  body: Extract<CodingSectionBody, { action: 'submit' }>
) {
  await settleIfExpired(userId, attemptId);
  const section = sittable(await loadOwned(prisma, userId, attemptId), 'CODING');
  if (!section.startedAt) throw conflict('Open the section before submitting it.');
  const challenge = dealtChallenge(section);
  const starter = starterFor(challenge, body.language);
  // Submit is final, so the budget is small; checked after the cheap state checks.
  await enforce(`assessment-submit:${userId}`, 5, 60_000);
  const result = await gradeCode(body.source, body.language, challenge);
  const signal: SimilaritySignal | null = result.passed
    ? await similaritySignal(userId, challenge.id, body.source, starter)
    : null;
  return { challengeId: challenge.id, result, signal };
}

/** Submit a section once. The last one in finishes the attempt in the same transaction. */
export async function submitSection(
  userId: string,
  attemptId: string,
  kind: SectionKind,
  body: SectionBody
): Promise<AttemptDTO> {
  const written: { id?: string; questionId?: string; answer?: string } = {};
  if (body.action !== 'submit') throw badRequest('Not a submission.');
  // A timed attempt judges a submit by when it arrived, not by how long the code runner took.
  const arrived = new Date();
  const coded = body.kind === 'CODING' ? await gradeSubmission(userId, attemptId, body) : null;
  const graded = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const attempt = await loadOwned(tx, userId, attemptId);
    // Late: nothing new counts, the attempt closes on what was saved, and the submit is refused below.
    if (await closeExpired(tx, attemptId, arrived)) return 'late' as const;
    const section = sittable(attempt, kind, arrived);
    if (!section.startedAt) throw conflict('Open the section before submitting it.');

    const now = new Date();
    const data: Prisma.AttemptSectionUpdateInput = { submittedAt: now };
    if (body.kind === 'CODING') {
      if (!coded) throw badRequest('Send code to submit.');
      data.answers = {
        language: body.language,
        source: body.source,
        ...verdictOf(coded.result),
      } as unknown as Prisma.InputJsonObject;
      // Score and total come from the same run, so a changed test bank cannot make them disagree.
      data.score = coded.result.passedCount;
      data.maxScore = coded.result.total;
      await recordSubmission(tx, {
        userId,
        challengeId: coded.challengeId,
        language: body.language,
        source: body.source,
        result: coded.result,
        signal: coded.signal,
      });
    } else if (body.kind === 'REASONING') {
      data.answers = String(body.answers).trim();
      data.needsReview = true;
    } else {
      const answers = Array.isArray(body.answers) ? body.answers : [];
      if (answers.length !== section.questionIds.length) {
        throw badRequest('Send one answer for each question, in order.');
      }
      const limit = attempt.assessment.sections.find((s) => s.kind === kind)?.timeLimitSec ?? null;
      const late = isLate(section.startedAt, now, limit);
      const rows = await tx.question.findMany({
        where: { id: { in: section.questionIds } },
        select: { id: true, answerIndex: true },
      });
      const key = new Map(rows.map((r) => [r.id, r.answerIndex]));
      data.answers = answers;
      data.score = late
        ? 0
        : countCorrect(
            answers,
            section.questionIds.map((id) => key.get(id) ?? null)
          );
      if (late) data.feedback = 'Time ran out before this section was submitted.';
    }
    await tx.attemptSection.update({ where: { id: section.id }, data });
    if (body.kind === 'REASONING') {
      Object.assign(written, {
        id: section.id,
        questionId: section.questionIds[0],
        answer: String(data.answers),
      });
    }

    const left = await tx.attemptSection.count({
      where: { attemptId, submittedAt: null },
    });
    // In time, but the clock ran out while the code was graded: close on the rest now.
    if (left > 0) return closeExpired(tx, attemptId);
    const waiting = await tx.attemptSection.count({ where: { attemptId, needsReview: true } });
    if (waiting > 0) {
      await tx.assessmentAttempt.update({
        where: { id: attemptId },
        data: { status: 'PENDING_REVIEW', submittedAt: now },
      });
      return false;
    } else {
      await tx.assessmentAttempt.update({ where: { id: attemptId }, data: { submittedAt: now } });
      await gradeAttempt(tx, attemptId);
      return true;
    }
  });
  if (graded === 'late') throw conflict(TIME_UP);
  // After the commit, so the reads do not hold the learner lock. Never throws.
  if (graded) await refreshAttributes(userId, new Date(), { force: true });
  // After the commit: the model call must not hold a transaction open.
  if (written.id)
    await aiFirstPass(written.id, written.questionId, written.answer).catch((err: unknown) => {
      // A failed AI mark leaves the answer for a human reviewer; log it, never return it.
      // Name and message only: a database error can carry stored text.
      const why = err instanceof Error ? `${err.name}: ${err.message}` : 'unknown error';
      console.error('[assessments:ai-first-pass]', why);
    });
  return readAttempt(userId, attemptId);
}

/** Let the AI mark a written answer: a confident mark is final, a doubtful one is left as a note for the reviewer. */
async function aiFirstPass(sectionId: string, questionId: string | undefined, answer: unknown) {
  const question = questionId
    ? await prisma.question.findUnique({
        where: { id: questionId },
        select: { prompt: true, rubric: true },
      })
    : null;
  if (!question) return;
  const verdict = await scoreReasoning({ ...question, answer: String(answer).trim() });
  if (!verdict) return;
  const { scorePercent, confidence, feedback } = verdict;
  if (confidence >= AI_REVIEW_CONFIDENCE) {
    await reviewSection(null, sectionId, { scorePercent, feedback, confidence });
  } else {
    // The schema has no field for a suggested score, so it leads the note.
    await prisma.attemptSection.updateMany({
      where: { id: sectionId, needsReview: true },
      data: { confidence, feedback: `Suggested score ${scorePercent}/100. ${feedback}` },
    });
  }
}

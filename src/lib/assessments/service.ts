import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { assertUnlocked } from '@/lib/skills/service';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import { gradeAttempt, reviewSection } from '@/lib/assessments/grading';
import { RESUME_WINDOW_MS, resolveNode } from '@/lib/assessments/node';
import { loadOwned, readAttempt, servedQuestions } from '@/lib/assessments/read';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { countCorrect, isLate, shuffle } from '@/lib/assessments/scoring';
import type { SectionBody } from '@/lib/assessments/schemas';
import type { AttemptDTO, OpenedSection, SectionKind } from '@/lib/assessments/types';

type Tx = Prisma.TransactionClient;

/** At or above this the AI's mark stands; below it the answer waits for a person. */
export const AI_REVIEW_CONFIDENCE = 0.7;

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
  const found = await resolveNode(ref);
  const attemptId = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await assertUnlocked(tx, userId, found);
    const node = await tx.skillNode.findUniqueOrThrow({
      where: { id: found.id },
      select: { id: true, name: true, difficulty: true },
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
      where: { assessmentId, kind: { not: 'CODING' } },
      orderBy: { sortOrder: 'asc' },
    });
    if (specs.length === 0) throw conflict('This skill has no test yet.');

    const sections: Prisma.AttemptSectionCreateWithoutAttemptInput[] = [];
    for (const spec of specs) {
      const pool = await tx.question.findMany({
        where: { skillId: node.id, kind: spec.kind, retiredAt: null },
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
    const created = await tx.assessmentAttempt.create({
      data: { userId, assessmentId, sections: { create: sections } },
      select: { id: true },
    });
    return created.id;
  });
  return readAttempt(userId, attemptId);
}

/** An attempt that can no longer be resumed can no longer be sat either. */
function assertNotExpired(startedAt: Date): void {
  if (startedAt.getTime() <= Date.now() - RESUME_WINDOW_MS) {
    throw conflict('This attempt has expired. Start a new one.');
  }
}

/** Open a section: the clock starts the first time only. */
export async function openSection(
  userId: string,
  attemptId: string,
  kind: SectionKind
): Promise<OpenedSection> {
  const attempt = await loadOwned(prisma, userId, attemptId);
  if (attempt.status !== 'IN_PROGRESS') throw conflict('This attempt is already finished.');
  assertNotExpired(attempt.startedAt);
  const section = attempt.sections.find((s) => s.kind === kind);
  if (!section) throw notFound('Section not found');
  if (section.submittedAt) throw conflict('This section has already been submitted.');

  await prisma.attemptSection.updateMany({
    where: { id: section.id, startedAt: null },
    data: { startedAt: new Date() },
  });
  const { startedAt } = await prisma.attemptSection.findUniqueOrThrow({
    where: { id: section.id },
    select: { startedAt: true },
  });
  return {
    kind,
    startedAt: startedAt!.toISOString(),
    now: new Date().toISOString(),
    timeLimitSec: attempt.assessment.sections.find((s) => s.kind === kind)?.timeLimitSec ?? null,
    questions: await servedQuestions(prisma, section.questionIds),
  };
}

/** Submit a section once. The last one in finishes the attempt in the same transaction. */
export async function submitSection(
  userId: string,
  attemptId: string,
  kind: SectionKind,
  body: SectionBody
): Promise<AttemptDTO> {
  const written: { id?: string; questionId?: string } = {};
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const attempt = await loadOwned(tx, userId, attemptId);
    if (attempt.status !== 'IN_PROGRESS') throw conflict('This attempt is already finished.');
    assertNotExpired(attempt.startedAt);
    const section = attempt.sections.find((s) => s.kind === kind);
    if (!section) throw notFound('Section not found');
    if (section.submittedAt) throw conflict('This section has already been submitted.');
    if (!section.startedAt) throw conflict('Open the section before submitting it.');

    const now = new Date();
    const data: Prisma.AttemptSectionUpdateInput = { submittedAt: now };
    if (kind === 'REASONING') {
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
    if (kind === 'REASONING') Object.assign(written, { id: section.id, questionId: section.questionIds[0] });

    const left = await tx.attemptSection.count({
      where: { attemptId, submittedAt: null },
    });
    if (left > 0) return;
    const waiting = await tx.attemptSection.count({ where: { attemptId, needsReview: true } });
    if (waiting > 0) {
      await tx.assessmentAttempt.update({
        where: { id: attemptId },
        data: { status: 'PENDING_REVIEW', submittedAt: now },
      });
    } else {
      await tx.assessmentAttempt.update({ where: { id: attemptId }, data: { submittedAt: now } });
      await gradeAttempt(tx, attemptId);
    }
  });
  // After the commit: the model call must not hold a transaction open.
  if (written.id) await aiFirstPass(written.id, written.questionId, body.answers).catch(() => {});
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

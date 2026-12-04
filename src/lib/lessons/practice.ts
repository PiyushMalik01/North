import { badRequest, notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import {
  CHECKPOINT_XP,
  EXPLAIN_XP,
  applyActivity,
  ensureProfile,
  lockUser,
  readProgress,
  type ProgressSnapshot,
} from '@/lib/progress/service';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { assertUnlocked } from '@/lib/skills/service';
import { requireVisibleLesson } from './feedback';

export interface CheckpointResultDTO {
  /** What was stored: the learner's first pick, which later picks never replace. */
  chosenIndex: number;
  correct: boolean;
  answerIndex: number;
  explanation: string | null;
  /** XP this answer earned: only the first, correct one pays. */
  xp: number;
  /** Fresh snapshot when XP was paid, so the header updates without a reload. */
  progress?: ProgressSnapshot;
}

/** XP for a first sentence the AI marks as a pass. Replaces, never adds to, the 2 XP self-check. */
export const EXPLAIN_AI_XP = 5;
export const AI_PASS_SCORE = 70;
export const AI_PASS_CONFIDENCE = 0.7;

/**
 * Length of a Say it straight answer, in characters. A spoken answer (about 20 seconds,
 * 30 to 50 words) is longer than a typed sentence, so voice has its own maximum.
 * The minimum is the same: the browser sends the transcript, never audio.
 */
export const EXPLAIN_MIN_TEXT = 1;
export const EXPLAIN_MAX_TEXT = 200;
export const EXPLAIN_MIN_VOICE = 1;
export const EXPLAIN_MAX_VOICE = 400;

export interface ExplainResultDTO {
  modelAnswer: string;
  /** The sentence the server kept; after a mark it is the marked one. */
  text: string;
  xp: number;
  /** The AI's mark of the first sentence, present once one exists. */
  ai?: { score: number; passed: boolean; feedback: string };
  progress?: ProgressSnapshot;
}

/** The learner's stored first answer with its grade, or null before they answer. */
export async function readCheckpointAnswer(
  userId: string,
  contentId: string
): Promise<CheckpointResultDTO | null> {
  await requireVisibleLesson(userId, contentId);
  const checkpoint = await prisma.lessonCheckpoint.findUnique({ where: { contentId } });
  if (!checkpoint) return null;
  const stored = await prisma.checkpointAnswer.findUnique({
    where: { userId_checkpointId: { userId, checkpointId: checkpoint.id } },
    select: { chosenIndex: true, correct: true },
  });
  if (!stored) return null;
  return {
    ...stored,
    answerIndex: checkpoint.answerIndex,
    explanation: checkpoint.explanation,
    xp: 0,
  };
}

/**
 * Grade a choice. Only the first answer is stored and only a correct first
 * answer pays. The learner lock plus the unique row decide a race, so two
 * parallel first answers pay once. A locked skill refuses, like ticking a lesson.
 */
export async function submitCheckpoint(
  userId: string,
  contentId: string,
  choice: number
): Promise<CheckpointResultDTO> {
  const lesson = await requireVisibleLesson(userId, contentId);

  // One transaction, so the grade and the stored row come from the same read.
  let result: CheckpointResultDTO;
  try {
    result = await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await ensureProfile(tx, userId);
      await assertUnlocked(tx, userId, lesson.skill);
      const checkpoint = await tx.lessonCheckpoint.findUnique({ where: { contentId } });
      if (!checkpoint) throw notFound('This lesson has no checkpoint');
      if (choice >= checkpoint.options.length) throw badRequest('Pick one of the options');
      const base = { answerIndex: checkpoint.answerIndex, explanation: checkpoint.explanation, xp: 0 };

      const correct = choice === checkpoint.answerIndex;
      const created = await tx.checkpointAnswer.createMany({
        data: [{ userId, checkpointId: checkpoint.id, chosenIndex: choice, correct }],
        skipDuplicates: true,
      });
      if (created.count === 0) {
        // Already answered: show what was stored, not a grade of this pick.
        const stored = await tx.checkpointAnswer.findUniqueOrThrow({
          where: { userId_checkpointId: { userId, checkpointId: checkpoint.id } },
          select: { chosenIndex: true, correct: true },
        });
        return { ...base, ...stored };
      }
      if (!correct) return { ...base, chosenIndex: choice, correct };
      await applyActivity(tx, userId, {
        action: 'lesson.checkpoint',
        xp: CHECKPOINT_XP,
        details: { skillId: lesson.skill.id, contentId },
      });
      return { ...base, chosenIndex: choice, correct, xp: CHECKPOINT_XP };
    });
  } catch (err) {
    // The checkpoint was deleted between the read and the insert.
    if ((err as { code?: string }).code === 'P2003') throw notFound('This lesson has no checkpoint');
    throw err;
  }

  return result.xp > 0 ? { ...result, progress: await readProgress(userId) } : result;
}

/**
 * Keep the learner's own words and reveal the model answer. The post that
 * creates the row is AI-marked first (when an AI is connected): a pass pays
 * 5 XP, anything else falls back to the 2 XP self-check. Either way the lesson
 * pays once, through the `xpAwarded` claim. No transaction spans the AI call.
 */
export async function submitExplanation(
  userId: string,
  contentId: string,
  input: { text: string; gotIt: boolean; via?: 'voice' | 'text' }
): Promise<ExplainResultDTO> {
  const lesson = await requireVisibleLesson(userId, contentId);
  if (!lesson.modelAnswer) throw notFound('This lesson has no explain prompt');
  const { text, gotIt } = input;
  const via = input.via ?? 'text';

  const { xp: selfXp, created } = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await ensureProfile(tx, userId);
    await assertUnlocked(tx, userId, lesson.skill);
    const existed = await tx.lessonExplanation.findUnique({
      where: { userId_contentId: { userId, contentId } },
      select: { id: true, aiMarkedAt: true },
    });
    await tx.lessonExplanation.upsert({
      where: { userId_contentId: { userId, contentId } },
      create: { userId, contentId, text, gotIt },
      // A marked sentence stays, so the mark never sits beside different words.
      update: existed?.aiMarkedAt ? { gotIt } : { text, gotIt },
    });
    // The reveal (gotIt false) comes first and creates the row, so a first
    // call that already says "got it" never saw the answer and pays nothing.
    if (!gotIt || !existed) return { xp: 0, created: !existed };
    const claimed = await tx.lessonExplanation.updateMany({
      where: { userId, contentId, xpAwarded: false },
      data: { xpAwarded: true },
    });
    if (claimed.count === 0) return { xp: 0, created: false };
    await applyActivity(tx, userId, {
      action: 'lesson.explain',
      xp: EXPLAIN_XP,
      details: { skillId: lesson.skill.id, contentId, via },
    });
    return { xp: EXPLAIN_XP, created: false };
  });

  // Only the creating reveal post (gotIt false) is marked; the learner lock made it unique.
  const aiXp =
    created && !gotIt && lesson.explainPrompt ? await markFirstSentence(userId, lesson, text, via) : 0;
  const xp = selfXp + aiXp;
  const mark = await prisma.lessonExplanation.findUnique({
    where: { userId_contentId: { userId, contentId } },
    select: { text: true, aiScore: true, aiPassed: true, aiFeedback: true },
  });
  const ai =
    mark?.aiScore != null && mark.aiFeedback
      ? { score: mark.aiScore, passed: mark.aiPassed === true, feedback: mark.aiFeedback }
      : undefined;

  return {
    modelAnswer: lesson.modelAnswer,
    text: mark?.text ?? text,
    xp,
    ...(ai ? { ai } : {}),
    ...(xp > 0 ? { progress: await readProgress(userId) } : {}),
  };
}

/** Mark the stored first sentence outside any transaction, then store the mark and pay a pass. */
async function markFirstSentence(
  userId: string,
  lesson: Awaited<ReturnType<typeof requireVisibleLesson>>,
  text: string,
  via: 'voice' | 'text'
): Promise<number> {
  const verdict = await scoreReasoning({
    prompt: lesson.explainPrompt ?? '',
    rubric: lesson.explainRubric.length
      ? lesson.explainRubric
      : [`Says the same as: ${lesson.modelAnswer}`],
    answer: text,
  });
  if (!verdict) return 0;
  const passed = verdict.scorePercent >= AI_PASS_SCORE && verdict.confidence >= AI_PASS_CONFIDENCE;
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const where = { userId, contentId: lesson.id };
    const marked = await tx.lessonExplanation.updateMany({
      where: { ...where, aiMarkedAt: null },
      data: {
        // Keep the sentence that was marked, even if another post changed it meanwhile.
        text,
        aiScore: verdict.scorePercent,
        aiFeedback: verdict.feedback,
        aiPassed: passed,
        aiMarkedAt: new Date(),
      },
    });
    if (marked.count === 0 || !passed) return 0;
    // The self-check may have paid while the AI was thinking; then nothing more is due.
    const claimed = await tx.lessonExplanation.updateMany({
      where: { ...where, xpAwarded: false },
      data: { xpAwarded: true },
    });
    if (claimed.count === 0) return 0;
    await applyActivity(tx, userId, {
      action: 'lesson.explain.ai',
      xp: EXPLAIN_AI_XP,
      details: { skillId: lesson.skill.id, contentId: lesson.id, via },
    });
    return EXPLAIN_AI_XP;
  });
}

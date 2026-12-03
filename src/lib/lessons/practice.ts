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

export interface ExplainResultDTO {
  modelAnswer: string;
  xp: number;
  progress?: ProgressSnapshot;
}

/** The learner's stored first answer with its grade, or null before they answer. */
export async function readCheckpointAnswer(
  userId: string,
  contentId: string
): Promise<CheckpointResultDTO | null> {
  await requireVisibleLesson(contentId);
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
  const lesson = await requireVisibleLesson(contentId);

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
 * Keep the learner's own words and reveal the model answer. The 2 XP is paid
 * once per lesson ever, the first time they say "I got it" after the reveal.
 */
export async function submitExplanation(
  userId: string,
  contentId: string,
  input: { text: string; gotIt: boolean }
): Promise<ExplainResultDTO> {
  const lesson = await requireVisibleLesson(contentId);
  if (!lesson.modelAnswer) throw notFound('This lesson has no explain prompt');
  const { text, gotIt } = input;

  const xp = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await ensureProfile(tx, userId);
    await assertUnlocked(tx, userId, lesson.skill);
    const existed = await tx.lessonExplanation.findUnique({
      where: { userId_contentId: { userId, contentId } },
      select: { id: true },
    });
    await tx.lessonExplanation.upsert({
      where: { userId_contentId: { userId, contentId } },
      create: { userId, contentId, text, gotIt },
      update: { text, gotIt },
    });
    // The reveal (gotIt false) comes first and creates the row, so a first
    // call that already says "got it" never saw the answer and pays nothing.
    if (!gotIt || !existed) return 0;
    const claimed = await tx.lessonExplanation.updateMany({
      where: { userId, contentId, xpAwarded: false },
      data: { xpAwarded: true },
    });
    if (claimed.count === 0) return 0;
    await applyActivity(tx, userId, {
      action: 'lesson.explain',
      xp: EXPLAIN_XP,
      details: { skillId: lesson.skill.id, contentId },
    });
    return EXPLAIN_XP;
  });

  return {
    modelAnswer: lesson.modelAnswer,
    xp,
    ...(xp > 0 ? { progress: await readProgress(userId) } : {}),
  };
}

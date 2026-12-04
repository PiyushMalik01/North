import { notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import { findNode } from '@/lib/skills/service';

export interface LessonFeedbackDTO {
  helpful: boolean;
  reason: string | null;
}

/**
 * A lesson the user may react to: published, on a node the signed-in skill
 * read can see (findNode, the same rule readNode uses). A locked node still
 * counts, because learners may read ahead.
 */
export async function requireVisibleLesson(userId: string, contentId: string) {
  const lesson = await prisma.learningContent.findFirst({
    where: { id: contentId, status: 'PUBLISHED' },
    select: { id: true, skillId: true, modelAnswer: true, explainPrompt: true, explainRubric: true },
  });
  const skill = lesson ? await findNode(userId, lesson.skillId) : null;
  if (!lesson || !skill) throw notFound('Lesson not found');
  return { ...lesson, skill };
}

export async function readFeedback(
  userId: string,
  contentId: string
): Promise<LessonFeedbackDTO | null> {
  await requireVisibleLesson(userId, contentId);
  return prisma.lessonFeedback.findUnique({
    where: { userId_contentId: { userId, contentId } },
    select: { helpful: true, reason: true },
  });
}

/** One answer per user and lesson; saying it again replaces the last one. */
export async function saveFeedback(
  userId: string,
  contentId: string,
  input: { helpful: boolean; reason?: string }
): Promise<LessonFeedbackDTO> {
  await requireVisibleLesson(userId, contentId);
  // A reason only explains "not helpful"; a changed answer drops the old one.
  const reason = input.helpful ? null : input.reason?.trim() || null;
  return prisma.lessonFeedback.upsert({
    where: { userId_contentId: { userId, contentId } },
    create: { userId, contentId, helpful: input.helpful, reason },
    update: { helpful: input.helpful, reason },
    select: { helpful: true, reason: true },
  });
}

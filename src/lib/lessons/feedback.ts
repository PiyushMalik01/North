import { notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

export interface LessonFeedbackDTO {
  helpful: boolean;
  reason: string | null;
}

/**
 * A lesson the user may react to: published, on a live skill in a published
 * tree. The same visibility the skill page uses. A locked skill still counts,
 * because learners may read ahead.
 */
async function requireVisibleLesson(contentId: string): Promise<void> {
  const lesson = await prisma.learningContent.findFirst({
    where: {
      id: contentId,
      status: 'PUBLISHED',
      skill: { retiredAt: null, tree: { published: true } },
    },
    select: { id: true },
  });
  if (!lesson) throw notFound('Lesson not found');
}

export async function readFeedback(
  userId: string,
  contentId: string
): Promise<LessonFeedbackDTO | null> {
  await requireVisibleLesson(contentId);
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
  await requireVisibleLesson(contentId);
  // A reason only explains "not helpful"; a changed answer drops the old one.
  const reason = input.helpful ? null : input.reason?.trim() || null;
  return prisma.lessonFeedback.upsert({
    where: { userId_contentId: { userId, contentId } },
    create: { userId, contentId, helpful: input.helpful, reason },
    update: { helpful: input.helpful, reason },
    select: { helpful: true, reason: true },
  });
}

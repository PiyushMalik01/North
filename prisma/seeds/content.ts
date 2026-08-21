import type { PrismaClient, CourseLevel, MaterialType } from '@prisma/client';
import { contentSeed } from '../../src/data/platform/content';
import { log } from './context';

/**
 * The learning catalogue: topics → courses → materials, plus roadmaps.
 *
 * Upsert by id, never wipe. The previous version deleted every content row
 * first, which cascaded into `UserMaterialProgress` and `UserCourseProgress`
 * and erased learner history — while leaving the XP those rows had earned
 * intact, so users kept points for work the database no longer recorded.
 */

const LEVEL: Record<string, CourseLevel> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};

const MTYPE: Record<string, MaterialType> = {
  video: 'VIDEO',
  article: 'ARTICLE',
  doc: 'DOC',
  link: 'LINK',
  exercise: 'EXERCISE',
};

export async function seedContent(prisma: PrismaClient): Promise<void> {
  for (const [i, t] of contentSeed.topics.entries()) {
    const fields = { name: t.name, slug: t.slug, blurb: t.blurb, sortOrder: i };
    await prisma.topic.upsert({
      where: { id: t.id },
      update: fields,
      create: { id: t.id, ...fields },
    });
  }

  for (const [i, c] of contentSeed.courses.entries()) {
    const fields = {
      topicId: c.topicId,
      title: c.title,
      level: LEVEL[c.level],
      summary: c.summary,
      tags: c.tags,
      xp: c.xp,
      proveId: c.proveId ?? null,
      sortOrder: i,
    };
    await prisma.course.upsert({
      where: { id: c.id },
      update: fields,
      create: { id: c.id, ...fields },
    });
  }

  for (const [i, m] of contentSeed.materials.entries()) {
    const fields = {
      courseId: m.courseId,
      type: MTYPE[m.type],
      title: m.title,
      url: m.url,
      minutes: m.minutes,
      sortOrder: i,
    };
    await prisma.material.upsert({
      where: { id: m.id },
      update: fields,
      create: { id: m.id, ...fields },
    });
  }

  for (const r of contentSeed.roadmaps) {
    await prisma.roadmap.upsert({
      where: { id: r.id },
      update: { title: r.title, blurb: r.blurb, topicId: r.topicId ?? null },
      create: { id: r.id, title: r.title, blurb: r.blurb, topicId: r.topicId ?? null },
    });
    // Steps are positional, so they are replaced wholesale — inside a
    // transaction, so a failure cannot leave the roadmap with no steps.
    await prisma.$transaction(async (tx) => {
      await tx.roadmapStep.deleteMany({ where: { roadmapId: r.id } });
      await tx.roadmapStep.createMany({
        data: r.steps.map((s, i) => ({
          roadmapId: r.id,
          courseId: s.courseId,
          order: i,
          note: s.note ?? null,
        })),
      });
    });
  }

  log(
    `✓ content: ${contentSeed.topics.length} topics, ${contentSeed.courses.length} courses, ` +
      `${contentSeed.materials.length} materials, ${contentSeed.roadmaps.length} roadmaps`
  );
}

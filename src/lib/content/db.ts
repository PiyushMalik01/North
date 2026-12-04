import { prisma } from '@/lib/prisma';
import { CourseLevel, MaterialType } from '@prisma/client';
import { notFound } from '@/lib/api/errors';
import {
  parsePayload,
  type CourseInput,
  type Entity,
  type MaterialInput,
  type Op,
  type RoadmapInput,
  type TopicInput,
} from '@/lib/content/schemas';
import type {
  Provider,
  SkillTag,
  Topic,
  Course,
  CourseModule,
  Material,
  Roadmap,
  RoadmapStep,
} from '@/data/platform/content';

// ─── Enum mappers ────────────────────────────────────────────────────────────
// The DB uses SCREAMING_CASE enums; the UI uses lowercase strings. These are the
// only two places that translation happens.

const LEVEL_TO_DB: Record<CourseInput['level'], CourseLevel> = {
  beginner: CourseLevel.BEGINNER,
  intermediate: CourseLevel.INTERMEDIATE,
  advanced: CourseLevel.ADVANCED,
};

const TYPE_TO_DB: Record<MaterialInput['type'], MaterialType> = {
  video: MaterialType.VIDEO,
  article: MaterialType.ARTICLE,
  doc: MaterialType.DOC,
  link: MaterialType.LINK,
  exercise: MaterialType.EXERCISE,
};

function fromDbLevel(level: CourseLevel): Course['level'] {
  return level.toLowerCase() as Course['level'];
}

function fromDbMaterialType(type: MaterialType): Material['type'] {
  return type.toLowerCase() as Material['type'];
}

// ─── getAllContent ───────────────────────────────────────────────────────────

/** Upper bound on a single catalogue read. The endpoint is public and runs on
 *  every page load, so it must not scale with the table. */
const MAX_ROWS = 2_000;

export async function getAllContent(): Promise<{
  providers: Provider[];
  topics: Topic[];
  skills: SkillTag[];
  courses: Course[];
  modules: CourseModule[];
  materials: Material[];
  roadmaps: Roadmap[];
}> {
  const [dbProviders, dbTopics, dbSkills, dbCourses, dbModules, dbMaterials, dbRoadmaps] =
    await Promise.all([
      prisma.provider.findMany({ orderBy: { name: 'asc' }, take: MAX_ROWS }),
      prisma.topic.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: MAX_ROWS }),
      prisma.skillTag.findMany({
        orderBy: [{ category: 'asc' }, { name: 'asc' }, { id: 'asc' }],
        take: MAX_ROWS,
      }),
      prisma.course.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        take: MAX_ROWS,
        // Notes are read one course at a time by /api/content/courses/[id]/notes.
        omit: { notes: true },
        include: {
          skills: { select: { skillId: true } },
          prerequisites: { select: { prereqId: true } },
        },
      }),
      prisma.courseModule.findMany({
        orderBy: [{ courseId: 'asc' }, { moduleNumber: 'asc' }],
        take: MAX_ROWS,
      }),
      prisma.material.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        take: MAX_ROWS,
      }),
    prisma.roadmap.findMany({
      include: { steps: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'asc' },
      take: MAX_ROWS,
    }),
  ]);

  const providers: Provider[] = dbProviders.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    websiteUrl: p.websiteUrl,
    ...(p.logoUrl != null ? { logoUrl: p.logoUrl } : {}),
  }));

  const topics: Topic[] = dbTopics.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    blurb: t.blurb,
  }));

  const skills: SkillTag[] = dbSkills.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
  }));

  const courses: Course[] = dbCourses.map((c) => ({
    id: c.id,
    topicId: c.topicId,
    title: c.title,
    level: fromDbLevel(c.level),
    summary: c.summary,
    tags: c.tags,
    xp: c.xp,
    ...(c.proveId != null ? { proveId: c.proveId } : {}),
    ...(c.code != null ? { code: c.code } : {}),
    ...(c.providerId != null ? { providerId: c.providerId } : {}),
    workloadHours: c.workloadHours,
    isFree: c.isFree,
    certAvailable: c.certAvailable,
    ...(c.thumbnailUrl != null ? { thumbnailUrl: c.thumbnailUrl } : {}),
    ...(c.externalUrl != null ? { externalUrl: c.externalUrl } : {}),
    skillIds: c.skills.map((s) => s.skillId),
    prereqIds: c.prerequisites.map((p) => p.prereqId),
  }));

  const modules: CourseModule[] = dbModules.map((m) => ({
    id: m.id,
    courseId: m.courseId,
    moduleNumber: m.moduleNumber,
    title: m.title,
    description: m.description,
    estimatedHours: m.estimatedHours,
    ...(m.url != null ? { url: m.url } : {}),
  }));

  const materials: Material[] = dbMaterials.map((m) => ({
    id: m.id,
    courseId: m.courseId,
    type: fromDbMaterialType(m.type),
    title: m.title,
    url: m.url,
    minutes: m.minutes,
  }));

  const roadmaps: Roadmap[] = dbRoadmaps.map((r) => ({
    id: r.id,
    title: r.title,
    blurb: r.blurb,
    ...(r.topicId != null ? { topicId: r.topicId } : {}),
    steps: r.steps.map(
      (s): RoadmapStep => ({
        courseId: s.courseId,
        ...(s.note != null ? { note: s.note } : {}),
      })
    ),
  }));

  return { providers, topics, skills, courses, modules, materials, roadmaps };
}

// ─── mutateContent ───────────────────────────────────────────────────────────

/** Place a new row at the end of its list instead of leaving every row at 0,
 *  which made `sortOrder` meaningless. */
async function nextSortOrder(
  model: 'topic' | 'course' | 'material',
  where: Record<string, string> = {}
): Promise<number> {
  const agg =
    model === 'topic'
      ? await prisma.topic.aggregate({ _max: { sortOrder: true } })
      : model === 'course'
        ? await prisma.course.aggregate({
            _max: { sortOrder: true },
            where: where as { topicId?: string },
          })
        : await prisma.material.aggregate({
            _max: { sortOrder: true },
            where: where as { courseId?: string },
          });
  return (agg._max.sortOrder ?? -1) + 1;
}

/**
 * Apply one CMS mutation. Ids are generated by the database on create - the
 * client used to supply them, which let an admin collide with an existing row.
 * Returns the affected id.
 */
export async function mutateContent(
  entity: Entity,
  op: Op,
  id: string | undefined,
  rawData: unknown
): Promise<string> {
  const data = parsePayload(entity, op, rawData);

  switch (entity) {
    case 'topic': {
      if (op === 'create') {
        const input = data as TopicInput;
        const row = await prisma.topic.create({
          data: {
            name: input.name,
            slug: input.slug,
            blurb: input.blurb,
            sortOrder: input.sortOrder ?? (await nextSortOrder('topic')),
          },
          select: { id: true },
        });
        return row.id;
      }
      if (op === 'update') {
        const row = await prisma.topic.update({
          where: { id: id! },
          data: data as Partial<TopicInput>,
          select: { id: true },
        });
        return row.id;
      }
      await prisma.topic.delete({ where: { id: id! } });
      return id!;
    }

    case 'course': {
      if (op === 'create') {
        const input = data as CourseInput;
        await assertExists('topic', input.topicId);
        const row = await prisma.course.create({
          data: {
            topicId: input.topicId,
            title: input.title,
            level: LEVEL_TO_DB[input.level],
            summary: input.summary,
            tags: input.tags,
            xp: input.xp,
            proveId: input.proveId ?? null,
            sortOrder: input.sortOrder ?? (await nextSortOrder('course', { topicId: input.topicId })),
          },
          select: { id: true },
        });
        return row.id;
      }
      if (op === 'update') {
        const patch = data as Partial<CourseInput>;
        const row = await prisma.course.update({
          where: { id: id! },
          data: {
            ...(patch.topicId !== undefined ? { topicId: patch.topicId } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.level !== undefined ? { level: LEVEL_TO_DB[patch.level] } : {}),
            ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
            ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
            ...(patch.xp !== undefined ? { xp: patch.xp } : {}),
            ...(patch.proveId !== undefined ? { proveId: patch.proveId ?? null } : {}),
            ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
          },
          select: { id: true },
        });
        return row.id;
      }
      await prisma.course.delete({ where: { id: id! } });
      return id!;
    }

    case 'material': {
      if (op === 'create') {
        const input = data as MaterialInput;
        await assertExists('course', input.courseId);
        const row = await prisma.material.create({
          data: {
            courseId: input.courseId,
            type: TYPE_TO_DB[input.type],
            title: input.title,
            url: input.url ?? null,
            minutes: input.minutes,
            sortOrder:
              input.sortOrder ?? (await nextSortOrder('material', { courseId: input.courseId })),
          },
          select: { id: true },
        });
        return row.id;
      }
      if (op === 'update') {
        const patch = data as Partial<MaterialInput>;
        const row = await prisma.material.update({
          where: { id: id! },
          data: {
            ...(patch.courseId !== undefined ? { courseId: patch.courseId } : {}),
            ...(patch.type !== undefined ? { type: TYPE_TO_DB[patch.type] } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.url !== undefined ? { url: patch.url ?? null } : {}),
            ...(patch.minutes !== undefined ? { minutes: patch.minutes } : {}),
            ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
          },
          select: { id: true },
        });
        return row.id;
      }
      await prisma.material.delete({ where: { id: id! } });
      return id!;
    }

    case 'roadmap': {
      if (op === 'create') {
        const input = data as RoadmapInput;
        const row = await prisma.roadmap.create({
          data: {
            title: input.title,
            blurb: input.blurb,
            topicId: input.topicId ?? null,
            steps: {
              create: input.steps.map((s, i) => ({
                courseId: s.courseId,
                order: i,
                note: s.note ?? null,
              })),
            },
          },
          select: { id: true },
        });
        return row.id;
      }
      if (op === 'update') {
        const patch = data as Partial<RoadmapInput>;
        // The step rewrite is delete-then-recreate; without a transaction a
        // failure between the two loses every step in the roadmap.
        await prisma.$transaction(async (tx) => {
          await tx.roadmap.update({
            where: { id: id! },
            data: {
              ...(patch.title !== undefined ? { title: patch.title } : {}),
              ...(patch.blurb !== undefined ? { blurb: patch.blurb } : {}),
              ...(patch.topicId !== undefined ? { topicId: patch.topicId ?? null } : {}),
            },
          });
          if (patch.steps !== undefined) {
            await tx.roadmapStep.deleteMany({ where: { roadmapId: id! } });
            if (patch.steps.length > 0) {
              await tx.roadmapStep.createMany({
                data: patch.steps.map((s, i) => ({
                  roadmapId: id!,
                  courseId: s.courseId,
                  order: i,
                  note: s.note ?? null,
                })),
              });
            }
          }
        });
        return id!;
      }
      await prisma.roadmap.delete({ where: { id: id! } });
      return id!;
    }
  }
}

async function assertExists(model: 'topic' | 'course', id: string): Promise<void> {
  const row =
    model === 'topic'
      ? await prisma.topic.findUnique({ where: { id }, select: { id: true } })
      : await prisma.course.findUnique({ where: { id }, select: { id: true } });
  if (!row) throw notFound(`${model} not found`);
}

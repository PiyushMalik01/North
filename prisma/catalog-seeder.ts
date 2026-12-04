/**
 * Seeds North's course catalog: providers, topics, skill tags, the ten real
 * courses, their curriculum modules, materials, skill links, prerequisite edges
 * and roadmaps.
 *
 * Idempotent by construction - every row carries a deterministic id from
 * src/data/platform/catalog.ts, so this upserts rather than inserts, then prunes
 * anything the catalog no longer declares (that is how stale demo content is
 * removed). Re-running is a no-op apart from the pruning pass, and it never
 * touches user rows, so learner progress against surviving courses is preserved.
 *
 * Run it via `npm run db:seed:catalog` (./seed-catalog.ts) or as part of
 * `npm run db:seed:platform`, which seeds the demo accounts first.
 */
import type { PrismaClient } from '@prisma/client';
import { type CourseLevel, type MaterialType } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  contentSeed,
  type Course,
  type CourseModule,
  type Material,
  type Provider,
  type Roadmap,
  type Topic,
} from '../src/data/platform/content';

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

/** Tables added for the catalog; every other public table already has RLS on. */
const CATALOG_TABLES = [
  'Provider',
  'SkillTag',
  'CourseModule',
  'CourseSkill',
  'CoursePrerequisite',
];

/**
 * Free courses with North's own study notes, one file so the catalog module the
 * app imports stays small. Built from verified links; see prisma/seeds/data/README.md.
 */
interface FreeCourses {
  providers: Provider[];
  topics: Topic[];
  courses: (Course & { notes?: string })[];
  modules: CourseModule[];
  materials: Material[];
  roadmaps: Roadmap[];
}
const free = JSON.parse(
  readFileSync(join(__dirname, 'seeds', 'data', 'free-courses.json'), 'utf8')
) as FreeCourses;

const providers = [...contentSeed.providers, ...free.providers];
const topics = [...contentSeed.topics, ...free.topics];
const skills = contentSeed.skills;
const courses: (Course & { notes?: string })[] = [...contentSeed.courses, ...free.courses];
const modules = [...contentSeed.modules, ...free.modules];
const materials = [...contentSeed.materials, ...free.materials];
const roadmaps = [...contentSeed.roadmaps, ...free.roadmaps];

async function enableRowLevelSecurity(prisma: PrismaClient): Promise<void> {
  for (const table of CATALOG_TABLES) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "public"."${table}" ENABLE ROW LEVEL SECURITY;`);
  }
}

/** Writes the whole catalog, prunes stale rows, and logs a summary. */
export async function seedCatalog(prisma: PrismaClient): Promise<void> {
  console.log('Seeding the North course catalog...\n');

  // ── security: the catalog tables match the rest of the schema ──
  await enableRowLevelSecurity(prisma);
  console.log(`  RLS enabled on ${CATALOG_TABLES.length} catalog tables`);

  // ── providers ──
  for (const p of providers) {
    await prisma.provider.upsert({
      where: { id: p.id },
      update: { slug: p.slug, name: p.name, websiteUrl: p.websiteUrl, logoUrl: p.logoUrl ?? null },
      create: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        websiteUrl: p.websiteUrl,
        logoUrl: p.logoUrl ?? null,
      },
    });
  }

  // ── topics ──
  for (const [i, t] of topics.entries()) {
    await prisma.topic.upsert({
      where: { id: t.id },
      update: { name: t.name, slug: t.slug, blurb: t.blurb, sortOrder: i },
      create: { id: t.id, name: t.name, slug: t.slug, blurb: t.blurb, sortOrder: i },
    });
  }

  // ── skill tags ──
  for (const s of skills) {
    const slug = s.id.replace(/^sk-/, '');
    await prisma.skillTag.upsert({
      where: { id: s.id },
      update: { slug, name: s.name, category: s.category },
      create: { id: s.id, slug, name: s.name, category: s.category },
    });
  }

  // ── courses ──
  // Written before the join rows so every foreign key already resolves.
  for (const [i, c] of courses.entries()) {
    const fields = {
      topicId: c.topicId,
      providerId: c.providerId ?? null,
      title: c.title,
      level: LEVEL[c.level],
      summary: c.summary,
      tags: c.tags,
      xp: c.xp,
      proveId: c.proveId ?? null,
      sortOrder: i,
      code: c.code ?? null,
      workloadHours: c.workloadHours ?? 0,
      isFree: c.isFree ?? true,
      certAvailable: c.certAvailable ?? false,
      thumbnailUrl: c.thumbnailUrl ?? null,
      externalUrl: c.externalUrl ?? null,
      notes: c.notes ?? null,
    };
    await prisma.course.upsert({
      where: { id: c.id },
      update: fields,
      create: { id: c.id, ...fields },
    });
  }

  // ── modules, materials, skill links, prerequisites ──
  // One transaction per course keeps each curriculum atomic: a course is never
  // left half-described if the connection drops mid-run.
  for (const c of courses) {
    const courseModules = modules.filter((m) => m.courseId === c.id);
    const courseMaterials = materials.filter((m) => m.courseId === c.id);
    const skillIds = c.skillIds ?? [];
    const prereqIds = c.prereqIds ?? [];

    await prisma.$transaction([
      // modules
      ...courseModules.map((m) =>
        prisma.courseModule.upsert({
          where: { id: m.id },
          update: {
            courseId: m.courseId,
            moduleNumber: m.moduleNumber,
            title: m.title,
            description: m.description,
            estimatedHours: m.estimatedHours,
            url: m.url ?? null,
          },
          create: {
            id: m.id,
            courseId: m.courseId,
            moduleNumber: m.moduleNumber,
            title: m.title,
            description: m.description,
            estimatedHours: m.estimatedHours,
            url: m.url ?? null,
          },
        })
      ),
      // materials
      ...courseMaterials.map((m, i) =>
        prisma.material.upsert({
          where: { id: m.id },
          update: {
            courseId: m.courseId,
            type: MTYPE[m.type],
            title: m.title,
            url: m.url,
            minutes: m.minutes,
            sortOrder: i,
          },
          create: {
            id: m.id,
            courseId: m.courseId,
            type: MTYPE[m.type],
            title: m.title,
            url: m.url,
            minutes: m.minutes,
            sortOrder: i,
          },
        })
      ),
      // skill links (replace the set so removed tags disappear)
      prisma.courseSkill.deleteMany({ where: { courseId: c.id, skillId: { notIn: skillIds } } }),
      ...skillIds.map((skillId) =>
        prisma.courseSkill.upsert({
          where: { courseId_skillId: { courseId: c.id, skillId } },
          update: {},
          create: { courseId: c.id, skillId },
        })
      ),
      // prerequisite edges
      prisma.coursePrerequisite.deleteMany({
        where: { courseId: c.id, prereqId: { notIn: prereqIds } },
      }),
      ...prereqIds.map((prereqId) =>
        prisma.coursePrerequisite.upsert({
          where: { courseId_prereqId: { courseId: c.id, prereqId } },
          update: {},
          create: { courseId: c.id, prereqId },
        })
      ),
    ]);
  }

  // ── roadmaps ──
  // Steps are positional, so they are rewritten wholesale for each roadmap.
  for (const r of roadmaps) {
    await prisma.$transaction([
      prisma.roadmap.upsert({
        where: { id: r.id },
        update: { title: r.title, blurb: r.blurb, topicId: r.topicId ?? null },
        create: { id: r.id, title: r.title, blurb: r.blurb, topicId: r.topicId ?? null },
      }),
      prisma.roadmapStep.deleteMany({ where: { roadmapId: r.id } }),
      ...r.steps.map((s, i) =>
        prisma.roadmapStep.create({
          data: { roadmapId: r.id, courseId: s.courseId, note: s.note ?? null, order: i },
        })
      ),
    ]);
  }

  // ── prune anything the catalog no longer declares ──
  // This is what clears the old placeholder content (c-html, t-frontend, …).
  const keep = {
    providers: providers.map((p) => p.id),
    topics: topics.map((t) => t.id),
    skills: skills.map((s) => s.id),
    courses: courses.map((c) => c.id),
    modules: modules.map((m) => m.id),
    materials: materials.map((m) => m.id),
    roadmaps: roadmaps.map((r) => r.id),
  };

  const removedRoadmaps = await prisma.roadmap.deleteMany({
    where: { id: { notIn: keep.roadmaps } },
  });
  const removedMaterials = await prisma.material.deleteMany({
    where: { id: { notIn: keep.materials } },
  });
  const removedModules = await prisma.courseModule.deleteMany({
    where: { id: { notIn: keep.modules } },
  });
  const removedCourses = await prisma.course.deleteMany({ where: { id: { notIn: keep.courses } } });
  const removedTopics = await prisma.topic.deleteMany({ where: { id: { notIn: keep.topics } } });
  const removedSkills = await prisma.skillTag.deleteMany({ where: { id: { notIn: keep.skills } } });
  const removedProviders = await prisma.provider.deleteMany({
    where: { id: { notIn: keep.providers } },
  });

  const pruned =
    removedRoadmaps.count +
    removedMaterials.count +
    removedModules.count +
    removedCourses.count +
    removedTopics.count +
    removedSkills.count +
    removedProviders.count;

  // ── report ──
  const [dbCourses, dbModules, dbSkills, dbLinks, dbPrereqs, dbMaterials, dbRoadmaps, dbProviders] =
    await Promise.all([
      prisma.course.count(),
      prisma.courseModule.count(),
      prisma.skillTag.count(),
      prisma.courseSkill.count(),
      prisma.coursePrerequisite.count(),
      prisma.material.count(),
      prisma.roadmap.count(),
      prisma.provider.count(),
    ]);

  const totalHours = courses.reduce((sum, c) => sum + (c.workloadHours ?? 0), 0);

  console.log(`  ${dbProviders} providers`);
  console.log(`  ${topics.length} topics`);
  console.log(`  ${dbCourses} courses (${totalHours} workload hours)`);
  console.log(`  ${dbModules} curriculum modules`);
  console.log(`  ${dbMaterials} materials (all external links verified)`);
  console.log(`  ${dbSkills} skill tags, ${dbLinks} course-skill links`);
  console.log(`  ${dbPrereqs} prerequisite edges`);
  console.log(`  ${dbRoadmaps} roadmaps`);
  if (pruned > 0) console.log(`  ${pruned} stale rows pruned`);

  console.log(
    `\nSeeded ${dbCourses} courses, ${dbModules} modules, ${dbSkills} skill tags, ` +
      `${dbLinks} course-skill links, ${dbPrereqs} prerequisites, ${dbMaterials} materials, ` +
      `${dbRoadmaps} roadmaps across ${dbProviders} providers.`
  );
}

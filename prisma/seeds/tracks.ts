import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Prisma, PrismaClient } from '@prisma/client';
import type { CurriculumSkill } from './data/curriculum';
import type { SkillQuestionSet, PracticeQuestionSet } from './data/questions/types';
import { CONTENT_TYPE, DIFFICULTY, branchSlug, xpForHours } from './skills';
import { ensureSkillTests, upsertQuestionSet } from './questions';
import { log } from './context';

/**
 * The skill tracks beside web development: Python and Data Science, and Cloud
 * and DevOps. Each is a whole tree in one file: branches, ten skills with
 * lessons (every link checked), a graded question bank and a practice pool.
 * Slugs carry a track prefix (py-, cloud-), so they never clash with the web tree.
 */
interface TrackFile {
  tree: { slug: string; name: string; description: string; category: string };
  branches: { name: string; description: string; order: number }[];
  skills: (Omit<CurriculumSkill, 'branch'> & { branch: string })[];
  questions: SkillQuestionSet[];
  practice: PracticeQuestionSet[];
}

const TRACKS = ['python-data-science.json', 'cloud-devops.json'];

/** Free catalog courses that teach each skill, by course code, best first. */
const NODE_COURSES: Record<string, string[]> = {
  'py-basics': ['CS50P'],
  'py-data-structures': ['CS50P', 'STRIVER-A2Z'],
  'py-functions-oop': ['CS50P'],
  'py-files-errors-modules': ['CS50P'],
  'py-numpy': ['KAGGLE-LEARN', 'MIT-1806'],
  'py-pandas': ['KAGGLE-LEARN'],
  'py-visualisation': ['KAGGLE-LEARN'],
  'py-statistics': ['HARVARD-STAT110', 'STATQUEST-ML'],
  'py-ml-sklearn': ['STATQUEST-ML', 'STANFORD-CS229'],
  'py-ml-project': ['FASTAI-PDL', 'KAGGLE-LEARN'],
  'cloud-linux-shell': ['MIT-MISSING-SEM'],
  'cloud-networking-basics': ['GS-CN'],
  'cloud-git-workflows': ['GIT-GITHUB', 'MIT-MISSING-SEM'],
  'cloud-docker': ['NANA-DOCKER'],
  'cloud-ci-cd': ['GH-ACTIONS'],
  'cloud-aws-core': ['AWS-PRA'],
  'cloud-iac-terraform': ['AWS-PRA'],
  'cloud-kubernetes': ['K8S-BASICS'],
  'cloud-observability': ['K8S-BASICS'],
  'cloud-security-iam': ['AWS-PRA', 'MS-AZ900'],
};

export async function seedTracks(prisma: PrismaClient): Promise<void> {
  for (const [i, file] of TRACKS.entries()) {
    const t = JSON.parse(
      readFileSync(join(__dirname, 'data', 'tracks', file), 'utf8')
    ) as TrackFile;
    await seedTrack(prisma, t, i + 1);
  }
}

async function seedTrack(prisma: PrismaClient, t: TrackFile, sortOrder: number): Promise<void> {
  const fields = {
    name: t.tree.name,
    description: t.tree.description,
    category: t.tree.category,
    sortOrder,
  };
  const tree = await prisma.skillTree.upsert({
    where: { slug: t.tree.slug },
    update: fields,
    create: { ...fields, slug: t.tree.slug },
    select: { id: true },
  });

  const branchIds: Record<string, string> = {};
  for (const b of t.branches) {
    const slug = branchSlug(b.name);
    const bf = { name: b.name, description: b.description, sortOrder: b.order };
    const branch = await prisma.skillBranch.upsert({
      where: { treeId_slug: { treeId: tree.id, slug } },
      update: bf,
      create: { ...bf, slug, treeId: tree.id },
      select: { id: true },
    });
    branchIds[b.name] = branch.id;
  }

  const nodeIds: Record<string, string> = {};
  let lessons = 0;
  for (const [i, skill] of t.skills.entries()) {
    const branchId = branchIds[skill.branch];
    if (!branchId)
      throw new Error(`${t.tree.slug}: "${skill.slug}" is in unknown branch "${skill.branch}"`);
    const nf = {
      name: skill.name,
      description: skill.description,
      whyNow: skill.whyNow,
      estimatedHours: skill.estimatedHours,
      difficulty: DIFFICULTY[skill.difficulty],
      topics: skill.topics,
      xp: xpForHours(skill.estimatedHours),
      exercise: skill.exercise as unknown as Prisma.InputJsonValue,
      branchId,
      sortOrder: i,
      retiredAt: null,
    };
    const node = await prisma.skillNode.upsert({
      where: { treeId_slug: { treeId: tree.id, slug: skill.slug } },
      update: nf,
      create: { ...nf, slug: skill.slug, treeId: tree.id },
      select: { id: true },
    });
    nodeIds[skill.slug] = node.id;
    for (const [order, lesson] of skill.lessons.entries()) {
      const content = {
        title: lesson.title,
        type: CONTENT_TYPE[lesson.kind],
        url: lesson.url ?? null,
        body: lesson.body ?? null,
        origin: 'CURATED' as const,
        source: lesson.source ?? null,
        minutes: lesson.estimatedMinutes,
        sortOrder: order,
      };
      await prisma.learningContent.upsert({
        where: { skillId_key: { skillId: node.id, key: lesson.id } },
        update: content,
        create: { ...content, key: lesson.id, skillId: node.id },
      });
      lessons += 1;
    }
  }

  // The file owns this tree's edges.
  const wanted = new Set<string>();
  for (const skill of t.skills) {
    for (const p of skill.prerequisites) {
      if (!nodeIds[p])
        throw new Error(`${t.tree.slug}: "${skill.slug}" lists unknown prerequisite "${p}"`);
      wanted.add(`${nodeIds[skill.slug]}:${nodeIds[p]}`);
    }
  }
  const edges = await prisma.skillPrerequisite.findMany({
    where: { skill: { treeId: tree.id } },
    select: { skillId: true, prerequisiteId: true },
  });
  for (const edge of edges) {
    if (!wanted.has(`${edge.skillId}:${edge.prerequisiteId}`)) {
      await prisma.skillPrerequisite.delete({ where: { skillId_prerequisiteId: edge } });
    }
  }
  for (const key of wanted) {
    const [skillId, prerequisiteId] = key.split(':');
    await prisma.skillPrerequisite.upsert({
      where: { skillId_prerequisiteId: { skillId, prerequisiteId } },
      update: {},
      create: { skillId, prerequisiteId },
    });
  }

  let questions = 0;
  const sets = [
    ...t.questions.map((set) => ({ set, practice: false })),
    ...t.practice.map((set) => ({ set, practice: true })),
  ];
  for (const { set, practice } of sets) {
    const skillId = nodeIds[set.skill];
    if (!skillId) throw new Error(`${t.tree.slug}: questions for unknown skill "${set.skill}"`);
    questions += await upsertQuestionSet(prisma, skillId, set, practice);
  }
  const live = await prisma.skillNode.findMany({
    where: { treeId: tree.id, retiredAt: null },
    select: { id: true, name: true, difficulty: true },
  });
  await ensureSkillTests(prisma, live);

  let links = 0;
  for (const [slug, codes] of Object.entries(NODE_COURSES)) {
    if (!nodeIds[slug]) continue;
    for (const [order, code] of codes.entries()) {
      const course = await prisma.course.findUnique({ where: { code }, select: { id: true } });
      if (!course) continue;
      await prisma.skillNodeCourse.upsert({
        where: { nodeId_courseId: { nodeId: nodeIds[slug], courseId: course.id } },
        update: { sortOrder: order },
        create: { nodeId: nodeIds[slug], courseId: course.id, sortOrder: order },
      });
      links += 1;
    }
  }

  log(
    `✓ ${t.tree.slug}: ${t.branches.length} branches, ${t.skills.length} skills, ${lessons} lessons, ${questions} questions, ${live.length} skill tests, ${links} course links`
  );
}

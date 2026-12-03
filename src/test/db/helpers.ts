import type { Role, User } from '@prisma/client';
import { prisma } from '@/lib/prisma';

/** Empty every application table. The migration history is left alone. */
export async function resetDatabase(): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

let counter = 0;

export async function createUser(role: Role = 'STUDENT'): Promise<User> {
  counter += 1;
  return prisma.user.create({
    data: { email: `user${counter}-${Date.now()}@test.local`, name: `Test User ${counter}`, role },
  });
}

/** One course with the given number of materials, in a throwaway topic. */
export async function createCourse(options: { materials: number; xp?: number }) {
  counter += 1;
  const topic = await prisma.topic.create({
    data: { name: `Topic ${counter}`, slug: `topic-${counter}-${Date.now()}`, blurb: 'Test topic' },
  });
  return prisma.course.create({
    data: {
      topicId: topic.id,
      title: `Course ${counter}`,
      summary: 'Test course',
      xp: options.xp ?? 100,
      materials: {
        create: Array.from({ length: options.materials }, (_, i) => ({
          title: `Material ${i + 1}`,
          sortOrder: i,
        })),
      },
    },
    include: { materials: { orderBy: { sortOrder: 'asc' } } },
  });
}

/**
 * A small tree: `first` (two lessons) -> `second` (one lesson) -> `third` (one
 * lesson). Returns the rows so a test can refer to them by name.
 */
export async function createSkillTree(options: { published?: boolean } = {}) {
  counter += 1;
  const tree = await prisma.skillTree.create({
    data: {
      slug: `tree-${counter}-${Date.now()}`,
      name: `Tree ${counter}`,
      description: 'Test tree',
      category: 'Test',
      published: options.published ?? true,
      branches: { create: { slug: 'core', name: 'Core', description: 'Test branch' } },
    },
    include: { branches: true },
  });
  const node = (slug: string, sortOrder: number, lessons: number) =>
    prisma.skillNode.create({
      data: {
        slug,
        name: `Node ${slug}`,
        description: 'Test node',
        estimatedHours: 2,
        difficulty: 'BEGINNER',
        xp: 150,
        sortOrder,
        treeId: tree.id,
        branchId: tree.branches[0].id,
        content: {
          create: Array.from({ length: lessons }, (_, i) => ({
            key: `l${i + 1}`,
            title: `Lesson ${i + 1}`,
            type: 'ARTICLE' as const,
            url: 'https://example.com/lesson',
            sortOrder: i,
          })),
        },
      },
      include: { content: { orderBy: { sortOrder: 'asc' } } },
    });
  const first = await node('first', 0, 2);
  const second = await node('second', 1, 1);
  const third = await node('third', 2, 1);
  await prisma.skillPrerequisite.createMany({
    data: [
      { skillId: second.id, prerequisiteId: first.id },
      { skillId: third.id, prerequisiteId: second.id },
    ],
  });
  return { tree, first, second, third };
}

export function jsonRequest(url: string, body: unknown): Request {
  return new Request(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** The second argument Next.js passes to a handler on a route with no params. */
export const NO_PARAMS = { params: Promise.resolve({}) };

export function getRequest(url: string): Request {
  return new Request(`http://localhost${url}`);
}

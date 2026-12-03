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

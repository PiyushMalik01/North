import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import type {
  ResourceInput,
  SemesterInput,
  SlotInput,
  SubjectInput,
  SubjectPatch,
  TaskInput,
  TaskPatch,
} from './schemas';
import type { AcademicsSnapshot, ResourceDTO } from './types';

/**
 * Server-side reads and writes for the academics hub.
 *
 * Every query is scoped by `userId`. A row id from the client is only ever used
 * together with the caller's id, so guessing another student's id finds nothing
 * and returns 404 rather than their data.
 */

const resourceSelect = {
  id: true,
  kind: true,
  subjectCode: true,
  subjectName: true,
  title: true,
  year: true,
  url: true,
  durationMin: true,
} as const;

export async function loadSnapshot(userId: string): Promise<AcademicsSnapshot> {
  const [semesters, subjects, slots, tasks] = await Promise.all([
    prisma.semester.findMany({
      where: { userId },
      orderBy: { number: 'asc' },
      select: { id: true, number: true, isCurrent: true },
    }),
    prisma.academicSubject.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        semesterId: true,
        name: true,
        code: true,
        credits: true,
        grade: true,
        syllabusProgress: true,
      },
    }),
    prisma.classSlot.findMany({
      where: { userId },
      orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
      select: {
        id: true,
        subjectId: true,
        weekday: true,
        startMinute: true,
        endMinute: true,
        room: true,
      },
    }),
    prisma.academicTask.findMany({
      where: { userId },
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take: 500,
      select: {
        id: true,
        subjectId: true,
        kind: true,
        title: true,
        dueAt: true,
        notes: true,
        doneAt: true,
      },
    }),
  ]);

  const codes = [...new Set(subjects.map((s) => s.code))];
  const resources: ResourceDTO[] = codes.length
    ? await prisma.academicResource.findMany({
        where: { subjectCode: { in: codes } },
        orderBy: [{ subjectCode: 'asc' }, { year: 'desc' }, { title: 'asc' }],
        take: 300,
        select: resourceSelect,
      })
    : [];

  return {
    semesters,
    subjects,
    slots,
    tasks: tasks.map((t) => ({
      ...t,
      dueAt: t.dueAt.toISOString(),
      doneAt: t.doneAt?.toISOString() ?? null,
    })),
    resources,
  };
}

/* ── ownership ─────────────────────────────────────────────────────────────── */

async function ownedSemester(userId: string, id: string) {
  const row = await prisma.semester.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw notFound('Semester not found');
  return row;
}

async function ownedSubject(userId: string, id: string) {
  const row = await prisma.academicSubject.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!row) throw notFound('Subject not found');
  return row;
}

/** Delete or update exactly one owned row, or 404. */
function expectOne(count: number, what: string): void {
  if (count === 0) throw notFound(`${what} not found`);
}

/* ── semesters ─────────────────────────────────────────────────────────────── */

export async function createSemester(userId: string, input: SemesterInput): Promise<void> {
  // A student's first semester is current by default; there is nothing else to pick.
  const existing = await prisma.semester.count({ where: { userId } });
  const makeCurrent = input.isCurrent ?? existing === 0;

  await prisma.$transaction(async (tx) => {
    if (makeCurrent) {
      await tx.semester.updateMany({
        where: { userId, isCurrent: true },
        data: { isCurrent: false },
      });
    }
    await tx.semester.create({ data: { userId, number: input.number, isCurrent: makeCurrent } });
  });
}

export async function setCurrentSemester(userId: string, id: string): Promise<void> {
  await ownedSemester(userId, id);
  await prisma.$transaction([
    prisma.semester.updateMany({ where: { userId, isCurrent: true }, data: { isCurrent: false } }),
    prisma.semester.update({ where: { id }, data: { isCurrent: true } }),
  ]);
}

export async function deleteSemester(userId: string, id: string): Promise<void> {
  const { count } = await prisma.semester.deleteMany({ where: { id, userId } });
  expectOne(count, 'Semester');
}

/* ── subjects ──────────────────────────────────────────────────────────────── */

export async function createSubject(userId: string, input: SubjectInput): Promise<void> {
  await ownedSemester(userId, input.semesterId);
  await prisma.academicSubject.create({
    data: {
      userId,
      semesterId: input.semesterId,
      name: input.name,
      code: input.code,
      credits: input.credits,
      grade: input.grade ?? null,
      syllabusProgress: input.syllabusProgress ?? 0,
    },
  });
}

export async function updateSubject(
  userId: string,
  id: string,
  patch: SubjectPatch
): Promise<void> {
  const { count } = await prisma.academicSubject.updateMany({ where: { id, userId }, data: patch });
  expectOne(count, 'Subject');
}

export async function deleteSubject(userId: string, id: string): Promise<void> {
  const { count } = await prisma.academicSubject.deleteMany({ where: { id, userId } });
  expectOne(count, 'Subject');
}

/* ── class slots ───────────────────────────────────────────────────────────── */

export async function createSlot(userId: string, input: SlotInput): Promise<void> {
  await ownedSubject(userId, input.subjectId);
  await prisma.classSlot.create({ data: { userId, ...input } });
}

export async function updateSlot(userId: string, id: string, input: SlotInput): Promise<void> {
  await ownedSubject(userId, input.subjectId);
  const { count } = await prisma.classSlot.updateMany({ where: { id, userId }, data: input });
  expectOne(count, 'Class');
}

export async function deleteSlot(userId: string, id: string): Promise<void> {
  const { count } = await prisma.classSlot.deleteMany({ where: { id, userId } });
  expectOne(count, 'Class');
}

/* ── tasks (exams, assignments) ────────────────────────────────────────────── */

export async function createTask(userId: string, input: TaskInput): Promise<void> {
  if (input.subjectId) await ownedSubject(userId, input.subjectId);
  await prisma.academicTask.create({
    data: {
      userId,
      subjectId: input.subjectId ?? null,
      kind: input.kind,
      title: input.title,
      dueAt: input.dueAt,
      notes: input.notes ?? null,
    },
  });
}

export async function updateTask(userId: string, id: string, patch: TaskPatch): Promise<void> {
  if (patch.subjectId) await ownedSubject(userId, patch.subjectId);
  const { done, ...fields } = patch;
  const { count } = await prisma.academicTask.updateMany({
    where: { id, userId },
    data: {
      ...fields,
      ...(done === undefined ? {} : { doneAt: done ? new Date() : null }),
    },
  });
  expectOne(count, 'Task');
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  const { count } = await prisma.academicTask.deleteMany({ where: { id, userId } });
  expectOne(count, 'Task');
}

/* ── admin: past papers and mocks ──────────────────────────────────────────── */

export async function listResources(): Promise<ResourceDTO[]> {
  return prisma.academicResource.findMany({
    orderBy: [{ subjectCode: 'asc' }, { kind: 'asc' }, { year: 'desc' }],
    take: 1000,
    select: resourceSelect,
  });
}

export async function createResource(input: ResourceInput): Promise<void> {
  await prisma.academicResource.create({
    data: { ...input, year: input.year ?? null, durationMin: input.durationMin ?? null },
  });
}

export async function updateResource(id: string, input: ResourceInput): Promise<void> {
  const { count } = await prisma.academicResource.updateMany({
    where: { id },
    data: { ...input, year: input.year ?? null, durationMin: input.durationMin ?? null },
  });
  expectOne(count, 'Paper');
}

export async function deleteResource(id: string): Promise<void> {
  const { count } = await prisma.academicResource.deleteMany({ where: { id } });
  expectOne(count, 'Paper');
}

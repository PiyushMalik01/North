import type { PrismaClient } from '@prisma/client';
import { log } from './context';

/**
 * Academics for the demo account, plus a starter set of past papers.
 *
 * Demo content, so it only runs behind SEED_DEMO_CONTENT. Every id is
 * deterministic, so a re-run overwrites rather than appends, and deadlines are
 * placed relative to the day the seed runs so the countdowns always read sensibly.
 */

const DEMO_EMAIL = 'piyush@north.dev';

interface SubjectSeed {
  key: string;
  name: string;
  code: string;
  credits: number;
  grade: string | null;
  progress: number;
}

const PAST: SubjectSeed[] = [
  {
    key: 'dsa',
    name: 'Data Structures and Algorithms',
    code: 'CS301',
    credits: 4,
    grade: 'O',
    progress: 100,
  },
  {
    key: 'dbms',
    name: 'Database Management Systems',
    code: 'CS302',
    credits: 3,
    grade: 'A+',
    progress: 100,
  },
  { key: 'os', name: 'Operating Systems', code: 'CS303', credits: 4, grade: 'A', progress: 100 },
  {
    key: 'coa',
    name: 'Computer Organisation',
    code: 'CS304',
    credits: 3,
    grade: 'B+',
    progress: 100,
  },
];

const CURRENT: SubjectSeed[] = [
  { key: 'cn', name: 'Computer Networks', code: 'CS401', credits: 4, grade: null, progress: 68 },
  {
    key: 'toc',
    name: 'Theory of Computation',
    code: 'CS402',
    credits: 3,
    grade: null,
    progress: 51,
  },
  { key: 'web', name: 'Web Technologies', code: 'CS403', credits: 3, grade: null, progress: 82 },
  { key: 'se', name: 'Software Engineering', code: 'CS404', credits: 3, grade: null, progress: 45 },
  {
    key: 'maths',
    name: 'Probability and Statistics',
    code: 'MA401',
    credits: 4,
    grade: null,
    progress: 60,
  },
];

/** [subject key, ISO weekday, start "HH:MM", end "HH:MM", room] */
const WEEK: [string, number, string, string, string][] = [
  ['cn', 1, '09:00', '10:00', 'LH-202'],
  ['toc', 1, '11:00', '12:00', 'LH-301'],
  ['web', 1, '14:00', '16:00', 'Lab-2'],
  ['se', 2, '10:00', '11:00', 'LH-104'],
  ['maths', 2, '12:00', '13:00', 'LH-301'],
  ['cn', 3, '09:00', '10:00', 'LH-202'],
  ['toc', 3, '11:00', '12:00', 'LH-301'],
  ['se', 3, '14:00', '15:00', 'LH-104'],
  ['web', 4, '10:00', '11:00', 'LH-203'],
  ['maths', 4, '12:00', '13:00', 'LH-301'],
  ['cn', 4, '15:00', '17:00', 'Lab-1'],
  ['toc', 5, '09:00', '10:00', 'LH-301'],
  ['maths', 5, '11:00', '12:00', 'LH-301'],
  ['se', 5, '14:00', '15:00', 'LH-104'],
];

/** [key, subject key or null, kind, title, days from now, hour, done] */
const TASKS: [
  string,
  string | null,
  'EXAM' | 'ASSIGNMENT' | 'QUIZ' | 'PROJECT',
  string,
  number,
  number,
  boolean,
][] = [
  ['cn-quiz', 'cn', 'QUIZ', 'Subnetting quiz', 2, 10, false],
  ['web-a2', 'web', 'ASSIGNMENT', 'Assignment 2: REST API with auth', 4, 23, false],
  ['midsem', null, 'EXAM', 'Mid-semester examinations begin', 12, 9, false],
  ['se-proj', 'se', 'PROJECT', 'SRS document, group submission', 18, 17, false],
  ['toc-a1', 'toc', 'ASSIGNMENT', 'DFA and NFA problem set', -3, 23, true],
  ['maths-a1', 'maths', 'ASSIGNMENT', 'Tutorial sheet 3', -1, 17, false],
];

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Starter past papers. Links are the institutions' own public pages. */
const PAPERS = [
  {
    id: 'paper-cs401-2024',
    kind: 'PYQ' as const,
    subjectCode: 'CS401',
    subjectName: 'Computer Networks',
    title: 'End semester examination',
    year: 2024,
    url: 'https://ocw.mit.edu/courses/6-829-computer-networks-fall-2002/pages/exams/',
    durationMin: null,
  },
  {
    id: 'paper-cs402-2023',
    kind: 'PYQ' as const,
    subjectCode: 'CS402',
    subjectName: 'Theory of Computation',
    title: 'Final examination',
    year: 2023,
    url: 'https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/pages/exams/',
    durationMin: null,
  },
  {
    id: 'paper-ma401-2023',
    kind: 'PYQ' as const,
    subjectCode: 'MA401',
    subjectName: 'Probability and Statistics',
    title: 'Final exam with solutions',
    year: 2023,
    url: 'https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/pages/exams/',
    durationMin: null,
  },
  {
    id: 'mock-cs401-1',
    kind: 'MOCK' as const,
    subjectCode: 'CS401',
    subjectName: 'Computer Networks',
    title: 'Practice mid-semester paper',
    year: null,
    url: 'https://ocw.mit.edu/courses/6-033-computer-system-engineering-spring-2018/pages/exams/',
    durationMin: 90,
  },
];

export async function seedAcademics(prisma: PrismaClient, demo: boolean): Promise<void> {
  if (!demo) {
    log('✓ demo academics skipped (set SEED_DEMO_CONTENT=true to include it)');
    return;
  }

  for (const p of PAPERS) {
    await prisma.academicResource.upsert({ where: { id: p.id }, create: p, update: p });
  }

  const user = await prisma.user.findUnique({ where: { email: DEMO_EMAIL }, select: { id: true } });
  if (!user) {
    log(`✓ demo academics: ${PAPERS.length} papers (no ${DEMO_EMAIL} account to give a semester)`);
    return;
  }
  const uid = user.id;
  const semId = (n: number) => `demo-sem-${uid}-${n}`;
  const subId = (key: string) => `demo-sub-${uid}-${key}`;

  await prisma.$transaction(async (tx) => {
    // Only this seed's semester may be current for the demo account.
    await tx.semester.updateMany({
      where: { userId: uid, id: { not: semId(5) } },
      data: { isCurrent: false },
    });
    for (const [n, current] of [
      [4, false],
      [5, true],
    ] as const) {
      await tx.semester.upsert({
        where: { id: semId(n) },
        create: { id: semId(n), userId: uid, number: n, isCurrent: current },
        update: { isCurrent: current },
      });
    }

    const subjects = [
      ...PAST.map((s) => ({ ...s, semesterId: semId(4) })),
      ...CURRENT.map((s) => ({ ...s, semesterId: semId(5) })),
    ];
    for (const s of subjects) {
      const data = {
        name: s.name,
        code: s.code,
        credits: s.credits,
        grade: s.grade,
        syllabusProgress: s.progress,
        semesterId: s.semesterId,
      };
      await tx.academicSubject.upsert({
        where: { id: subId(s.key) },
        create: { id: subId(s.key), userId: uid, ...data },
        update: data,
      });
    }

    for (const [i, [key, weekday, start, end, room]] of WEEK.entries()) {
      const id = `demo-slot-${uid}-${i}`;
      const data = {
        subjectId: subId(key),
        weekday,
        startMinute: toMinutes(start),
        endMinute: toMinutes(end),
        room,
      };
      await tx.classSlot.upsert({
        where: { id },
        create: { id, userId: uid, ...data },
        update: data,
      });
    }

    const today = new Date();
    for (const [key, subject, kind, title, days, hour, done] of TASKS) {
      const id = `demo-task-${uid}-${key}`;
      const dueAt = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + days,
        hour,
        0
      );
      const data = {
        subjectId: subject ? subId(subject) : null,
        kind,
        title,
        dueAt,
        doneAt: done ? new Date(dueAt.getTime() - 86_400_000) : null,
      };
      await tx.academicTask.upsert({
        where: { id },
        create: { id, userId: uid, ...data },
        update: data,
      });
    }
  });

  log(
    `✓ demo academics: 2 semesters, ${PAST.length + CURRENT.length} subjects, ${WEEK.length} classes, ${TASKS.length} deadlines, ${PAPERS.length} papers`
  );
}

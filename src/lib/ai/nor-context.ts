import { getAllContent } from '@/lib/content/db';
import { readProgress } from '@/lib/progress/service';
import { loadSnapshot } from '@/lib/academics/service';
import { formatGpa, summarize } from '@/lib/academics/grades';
import { formatHHMM } from '@/lib/academics/time';
import { TASK_KIND_LABEL, type AcademicsSnapshot } from '@/lib/academics/types';

/**
 * The grounding context for Nor, the in-app assistant.
 *
 * Nor answers questions about *this* platform and *this* learner, so the only
 * safe way to run it is to hand the model the real rows and forbid it from
 * inventing anything else. Every fact below is read server-side at request
 * time: the client sends messages and nothing more, so a caller cannot claim to
 * have 90,000 XP or invent a course that does not exist and have Nor repeat it.
 *
 * The catalog is small enough (tens of courses) to inline in full, which is
 * what makes this reliable rather than approximate: there is no retrieval step
 * that can miss the relevant row.
 */

export interface NorContext {
  name: string;
  isAdmin: boolean;
  xp: number;
  level: number;
  rank: string;
  streakDays: number;
  goal: string | null;
  completedCourses: string[];
  inProgress: { title: string; done: number; total: number; nextMaterial: string | null }[];
  catalog: string[];
  notStartedCount: number;
  /** The learner's own coursework from Chart. Absent when they have not set it up. */
  academics?: NorAcademics;
}

export interface NorAcademics {
  semester: number | null;
  cgpa: string;
  sgpa: string;
  subjects: string[];
  todayLabel: string;
  today: string[];
  deadlines: string[];
  overdue: number;
}

/**
 * Class times are stored in the college's local time. The server runs in UTC,
 * so "today" and due dates are worked out in this zone.
 */
const APP_TIMEZONE = process.env.APP_TIMEZONE?.trim() || 'Asia/Kolkata';

export function summarizeAcademics(
  snap: AcademicsSnapshot,
  now: Date = new Date()
): NorAcademics | undefined {
  if (snap.semesters.length === 0) return undefined;
  const current =
    snap.semesters.find((s) => s.isCurrent) ?? snap.semesters[snap.semesters.length - 1];
  const subjects = snap.subjects.filter((s) => s.semesterId === current.id);
  const byId = new Map(snap.subjects.map((s) => [s.id, s]));

  const weekdayShort = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: APP_TIMEZONE,
  }).format(now);
  const todayIso = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekdayShort) + 1;
  const todayLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    timeZone: APP_TIMEZONE,
  }).format(now);
  const dueFmt = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: APP_TIMEZONE,
  });

  const open = snap.tasks.filter((t) => !t.doneAt);
  const upcoming = open.filter((t) => new Date(t.dueAt).getTime() >= now.getTime()).slice(0, 6);

  return {
    semester: current.number,
    cgpa: formatGpa(summarize(snap.subjects).gpa),
    sgpa: formatGpa(summarize(subjects).gpa),
    subjects: subjects.map(
      (s) =>
        `${s.code} ${s.name}, ${s.credits} credits, ${s.grade ? `grade ${s.grade}` : 'not graded yet'}, ${s.syllabusProgress}% of syllabus covered`
    ),
    todayLabel,
    today: snap.slots
      .filter((c) => c.weekday === todayIso && subjects.some((s) => s.id === c.subjectId))
      .sort((a, b) => a.startMinute - b.startMinute)
      .map(
        (c) =>
          `${formatHHMM(c.startMinute)} to ${formatHHMM(c.endMinute)} ${byId.get(c.subjectId)?.name ?? ''}${c.room ? ` in ${c.room}` : ''}`
      ),
    deadlines: upcoming.map((t) => {
      const code = t.subjectId ? byId.get(t.subjectId)?.code : null;
      return `${TASK_KIND_LABEL[t.kind]}: "${t.title}"${code ? ` (${code})` : ''}, due ${dueFmt.format(new Date(t.dueAt))}`;
    }),
    overdue: open.length - open.filter((t) => new Date(t.dueAt).getTime() >= now.getTime()).length,
  };
}

/** Zones that read from the database, and zones that are still authored files. */
const LIVE_ZONES = [
  '/dashboard - the learner home: xp, streak, next step, course shelf',
  '/trace - the course catalog, curriculum and per-course material lists',
  '/huddle - community rooms, posts, comments, votes and direct messages',
  '/perch - the leaderboard, which is opt-in and off by default',
  '/halo - the learner profile, goal and attributes',
  '/settings - account and preferences',
  "/chart - the student's own semesters, subjects, grades (SGPA and CGPA), timetable, exam and assignment deadlines, and past papers",
];

const STATIC_ZONES = ['/prove', '/spark', '/drift', '/flare', '/ping', '/field'];

export async function buildNorContext(
  userId: string,
  name: string | null,
  role: string
): Promise<NorContext> {
  const [progress, content, academicsSnap] = await Promise.all([
    readProgress(userId),
    getAllContent(),
    // Coursework is extra context: if it fails to load, Nor still answers the rest.
    loadSnapshot(userId).catch(() => null),
  ]);

  const done = new Set(progress.completedMaterialIds);
  const doneCourses = new Set(progress.completedCourseIds);

  const completedCourses: string[] = [];
  const inProgress: NorContext['inProgress'] = [];
  const catalog: string[] = [];
  let notStartedCount = 0;

  for (const course of content.courses) {
    const provider = content.providers.find((p) => p.id === course.providerId);
    const topic = content.topics.find((t) => t.id === course.topicId);
    const mats = content.materials.filter((m) => m.courseId === course.id);
    const doneCount = mats.filter((m) => done.has(m.id)).length;

    catalog.push(
      [
        `"${course.title}"`,
        `id=${course.id}`,
        provider ? `by ${provider.name}` : null,
        topic ? `topic=${topic.name}` : null,
        `level=${course.level}`,
        `${course.xp}xp`,
        course.workloadHours ? `${course.workloadHours}h` : null,
        `${mats.length} materials`,
        course.externalUrl ? `source=${course.externalUrl}` : null,
      ]
        .filter(Boolean)
        .join(', ')
    );

    if (doneCourses.has(course.id)) {
      completedCourses.push(course.title);
    } else if (doneCount > 0) {
      const next = mats.find((m) => !done.has(m.id));
      inProgress.push({
        title: course.title,
        done: doneCount,
        total: mats.length,
        nextMaterial: next?.title ?? null,
      });
    } else {
      notStartedCount += 1;
    }
  }

  return {
    name: name?.trim() || 'there',
    isAdmin: role === 'ADMIN',
    xp: progress.xp,
    level: progress.level,
    rank: progress.rank,
    streakDays: progress.streakDays,
    goal: progress.goal,
    completedCourses,
    inProgress,
    catalog,
    notStartedCount,
    academics: academicsSnap ? summarizeAcademics(academicsSnap) : undefined,
  };
}

/**
 * Render the context into a system prompt.
 *
 * The rules are deliberately blunt and come before the data. A model that is
 * told "here is the catalog" will happily add a plausible eleventh course when
 * asked for a recommendation; one that is told to answer only from the list and
 * to say when something is absent will not.
 */
export function renderNorSystemPrompt(ctx: NorContext): string {
  const lines: string[] = [];

  lines.push(
    'You are Nor, the assistant built into North, a skill intelligence platform for college students.',
    '',
    'HOW YOU MUST ANSWER:',
    '- Answer only from the CONTEXT below. It is the complete truth about this learner and this platform.',
    '- Never invent a course, provider, lesson, URL, number, deadline, price or feature. If it is not in CONTEXT, it does not exist.',
    '- If you are asked something CONTEXT does not cover, say plainly that you do not have that information, and point at the part of the app that would. Do not guess.',
    '- Never state XP, streaks, levels or progress other than the exact figures in CONTEXT.',
    '- When you recommend a course, name one from the CATALOG list and give its real reason (level, length, reward, what they have already finished).',
    '- Link only to paths listed under NAVIGATION, or to a course source URL that appears in CATALOG.',
    '- You cannot perform actions: you cannot mark work complete, change settings, award XP or post to the community. Tell the learner where to do it themselves.',
    '',
    'TONE:',
    '- Warm, direct, and brief. Two or three short sentences is usually right.',
    '- Plain language. No emoji, no exclamation marks, no hype.',
    '- Never output option tags, data tags, or any bracketed machine syntax. You are having a normal conversation.',
    '- Write plain text. No markdown: no asterisks for bold, no headings, no bullet characters. The chat panel renders text exactly as you write it.',
    ''
  );

  lines.push('CONTEXT', '', `LEARNER: ${ctx.name}${ctx.isAdmin ? ' (platform admin)' : ''}`);
  lines.push(
    `- ${ctx.xp} xp, level ${ctx.level}, rank ${ctx.rank}, ${ctx.streakDays}-day streak.`,
    `- Goal: ${ctx.goal ?? 'not set yet. They can set one in /halo.'}`
  );

  lines.push(
    ctx.completedCourses.length
      ? `- Completed courses: ${ctx.completedCourses.join('; ')}.`
      : '- Completed courses: none yet.'
  );

  if (ctx.inProgress.length) {
    lines.push('- In progress:');
    for (const c of ctx.inProgress) {
      lines.push(
        `  - ${c.title}: ${c.done} of ${c.total} materials done.` +
          (c.nextMaterial ? ` Next up: "${c.nextMaterial}".` : '')
      );
    }
  } else {
    lines.push('- In progress: nothing started.');
  }
  lines.push(`- Courses not started: ${ctx.notStartedCount}.`, '');

  const a = ctx.academics;
  if (a) {
    lines.push(
      `ACADEMICS (their college coursework, from /chart${a.semester ? `, semester ${a.semester}` : ''}):`,
      `- CGPA ${a.cgpa} across all semesters. This semester's SGPA: ${a.sgpa === '-' ? 'not available until grades are in' : a.sgpa}.`
    );
    lines.push(
      a.subjects.length ? '- Subjects this semester:' : '- Subjects this semester: none added yet.'
    );
    for (const s of a.subjects) lines.push(`  - ${s}`);
    lines.push(
      a.today.length
        ? `- Classes today (${a.todayLabel}): ${a.today.join('; ')}.`
        : `- Classes today (${a.todayLabel}): none on their timetable.`
    );
    lines.push(
      a.deadlines.length
        ? '- Upcoming deadlines, nearest first:'
        : '- Upcoming deadlines: none recorded.'
    );
    for (const d of a.deadlines) lines.push(`  - ${d}`);
    if (a.overdue > 0)
      lines.push(
        `- ${a.overdue} deadline${a.overdue === 1 ? ' is' : 's are'} past due and not ticked off.`
      );
    lines.push(
      '- Only mention coursework that is listed here. They add or edit subjects, classes and deadlines themselves in /chart.',
      ''
    );
  } else {
    lines.push(
      'ACADEMICS: not set up yet. If they ask about classes, exams or grades, suggest adding their semester in /chart.',
      ''
    );
  }

  lines.push(`CATALOG (${ctx.catalog.length} courses, this is all of them):`);
  for (const c of ctx.catalog) lines.push(`- ${c}`);
  lines.push('');

  lines.push('NAVIGATION (real pages you may point to):');
  for (const z of LIVE_ZONES) lines.push(`- ${z}`);
  lines.push('- A course opens at /trace/course/<id> using an id from CATALOG.');
  if (ctx.isAdmin) {
    lines.push(
      '- /admin, /admin/users, /admin/content, /admin/moderation, /admin/system, /admin/ai (this learner is an admin).'
    );
  }
  lines.push('');

  lines.push(
    'NOT BUILT YET:',
    `These sections exist in the navigation but show authored placeholder content, not the learner's own data: ${STATIC_ZONES.join(', ')}.`,
    'If asked about them, say they are not live yet rather than describing what they would show.'
  );

  return lines.join('\n');
}

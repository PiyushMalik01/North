import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound, tooMany } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { awardPractice } from '@/lib/play/xp';
import { pastDeadline } from '@/lib/assessments/scoring';
import { readablePapers } from '@/lib/papers/access';
import { paperMeta, questionDto, questionSelect } from '@/lib/papers/read';
import type { AnswerMap } from '@/lib/papers/schemas';
import { TIME_UP, close, loadOwned, savedOf, settle } from '@/lib/papers/clock';
import type { Owned, Saved } from '@/lib/papers/clock';

/** Merge answers after checking each against the paper's own questions. Ids not on the paper are dropped. */
function merge(a: Owned, incoming: AnswerMap): Saved {
  const byId = new Map(a.paper.questions.map((q) => [q.id, q]));
  const kept: Saved = {};
  for (const [id, v] of Object.entries(incoming)) {
    const q = byId.get(id);
    if (!q) continue;
    if (q.kind === 'CHOICE') {
      if (v !== null && !(typeof v === 'number' && v >= 0 && v < q.options.length))
        throw badRequest('Choose one of the options');
    } else if (typeof v !== 'string') throw badRequest('A written answer is text');
    kept[id] = v;
  }
  return { ...savedOf(a), ...kept };
}

/** The attempt as the learner may see it: keys only once it is graded. */
export async function readAttempt(userId: string, id: string) {
  await settle(userId, { id });
  const a = await prisma.paperAttempt.findFirst({
    where: { id, userId, paper: await readablePapers(userId) },
    include: {
      paper: { select: { ...paperMeta, questions: { select: questionSelect, orderBy: { position: 'asc' } } } },
    },
  });
  if (!a) throw notFound('Attempt not found');
  const graded = a.status === 'GRADED';
  return {
    id: a.id,
    status: a.status,
    paper: { ...a.paper, questions: a.paper.questions.map((q) => questionDto(q, graded)) },
    startedAt: a.startedAt,
    deadlineAt: a.deadlineAt,
    now: new Date(),
    submittedAt: a.submittedAt,
    answers: a.answers,
    ...(graded
      ? { score: a.score, maxScore: a.maxScore, timedOut: a.timedOut, selfMarks: a.selfMarks }
      : {}),
  };
}

/**
 * Start an attempt, or resume the one on the clock. An expired one is closed first.
 * A learner may start 10 new attempts an hour; a resume is free.
 */
export async function startAttempt(userId: string, slug: string) {
  const id = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const paper = await tx.paper.findFirst({
      where: { AND: [{ slug }, await readablePapers(userId, tx)] },
      select: { id: true, minutes: true, _count: { select: { questions: true } } },
    });
    if (!paper) throw notFound('Paper not found');
    if (!paper._count.questions) throw conflict('This paper has no questions yet.');
    const running = await tx.paperAttempt.findFirst({
      where: { userId, paperId: paper.id, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    });
    if (running) {
      if (!pastDeadline(running.deadlineAt, new Date())) return running.id;
      const full = await loadOwned(tx, userId, running.id, false);
      if (full) await close(tx, full, true);
    }
    const recent = await tx.paperAttempt.count({
      where: { userId, startedAt: { gte: new Date(Date.now() - 60 * 60_000) } },
    });
    if (recent >= 10) throw tooMany('Too many new attempts. Try again later.');
    const now = Date.now();
    const made = await tx.paperAttempt.create({
      data: { userId, paperId: paper.id, startedAt: new Date(now), deadlineAt: new Date(now + paper.minutes * 60_000) },
      select: { id: true },
    });
    return made.id;
  });
  return readAttempt(userId, id);
}

/** Save answers. After the deadline plus the grace the attempt is closed on what was saved and this is a 409. */
export async function saveAnswers(userId: string, id: string, answers: AnswerMap) {
  const out = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const a = await loadOwned(tx, userId, id);
    if (!a) throw notFound('Attempt not found');
    if (a.status !== 'IN_PROGRESS') return { refused: 'This attempt is already handed in.' };
    if (pastDeadline(a.deadlineAt, new Date())) {
      await close(tx, a, true);
      return { refused: TIME_UP };
    }
    const merged = merge(a, answers);
    await tx.paperAttempt.update({ where: { id }, data: { answers: merged } });
    return { answers: merged, deadlineAt: a.deadlineAt, now: new Date() };
  });
  if ('refused' in out) throw conflict(out.refused);
  return out;
}

/** Hand in: optional last answers, then graded. A second submit returns the graded attempt. */
export async function submitAttempt(userId: string, id: string, answers?: AnswerMap) {
  const out = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const a = await loadOwned(tx, userId, id);
    if (!a) throw notFound('Attempt not found');
    if (a.status !== 'IN_PROGRESS') return 'done';
    if (pastDeadline(a.deadlineAt, new Date())) {
      await close(tx, a, true);
      return 'expired';
    }
    const next = { ...a, answers: answers ? merge(a, answers) : a.answers };
    await close(tx, next, false);
    await tx.paperAttempt.update({ where: { id }, data: { answers: next.answers as Prisma.InputJsonValue } });
    // A handed-in paper counts as a play day, like a handed-in mock. It pays no XP.
    await awardPractice(tx, userId, { action: 'play.paper', xp: 0, details: { paperId: a.paper.id } });
    return 'done';
  });
  if (out === 'expired') throw conflict(TIME_UP);
  return readAttempt(userId, id);
}

/** The learner's own marking of their written answers. It never touches `score`. */
export async function selfMark(userId: string, id: string, marks: Record<string, number>) {
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const a = await loadOwned(tx, userId, id);
    if (!a) throw notFound('Attempt not found');
    if (a.status !== 'GRADED') throw conflict('Hand in the attempt before you mark it.');
    const written = new Map(a.paper.questions.filter((q) => q.kind === 'WRITTEN').map((q) => [q.id, q.marks]));
    for (const [qid, m] of Object.entries(marks)) {
      const max = written.get(qid);
      if (max === undefined) throw badRequest('Only written questions of this paper can be marked');
      if (m > max) throw badRequest(`A question here is worth at most ${max} marks`);
    }
    await tx.paperAttempt.update({
      where: { id },
      data: { selfMarks: { ...((a.selfMarks ?? {}) as Record<string, number>), ...marks } },
    });
  });
  return readAttempt(userId, id);
}

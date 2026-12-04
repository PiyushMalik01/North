/** Pure helpers for the paper screens. No React, no network. */

export type AnswerValue = number | string | null;
export type Answers = Record<string, AnswerValue>;

export interface Clock {
  deadlineAt: string;
  /** The server's clock when it answered. */
  serverNow: string;
  /** `performance.now()` at the middle of the request. Only its change over time is used. */
  receivedAt: number;
}

/** Milliseconds left on the attempt: server time left, minus how long ago the answer arrived. */
export function msLeft(c: Clock, localNow: number): number {
  const base = Date.parse(c.deadlineAt) - Date.parse(c.serverNow);
  return Math.max(0, base - Math.max(0, localNow - c.receivedAt));
}

export function formatLeft(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

/** A sentence for screen readers that changes only at a few thresholds, never every second. */
export function milestone(ms: number): string {
  if (ms <= 0) return 'Time is up.';
  if (ms <= 60_000) return 'Less than one minute left.';
  if (ms <= 300_000) return 'Less than five minutes left.';
  if (ms <= 600_000) return 'Less than ten minutes left.';
  return '';
}

interface Askable {
  id: string;
  kind: 'CHOICE' | 'WRITTEN';
}

export function isAnswered(q: Askable, v: AnswerValue | undefined): boolean {
  return q.kind === 'CHOICE' ? typeof v === 'number' : typeof v === 'string' && v.trim() !== '';
}

export function unansweredCount(questions: Askable[], answers: Answers): number {
  return questions.filter((q) => !isAnswered(q, answers[q.id])).length;
}

/** Only answers to questions on this paper, texts cut to the server's limit. */
export function answersPayload(questions: Askable[], answers: Answers, maxText = 5000): Answers {
  const out: Answers = {};
  for (const q of questions) {
    const v = answers[q.id];
    if (v === undefined) continue;
    out[q.id] = typeof v === 'string' ? v.slice(0, maxText) : v;
  }
  return out;
}

export type Step = 'run' | 'mark' | 'review';

/** Which screen an attempt belongs on, from what the server says about it. */
export function attemptStep(a: {
  status: string;
  paper: { questions: Askable[] };
  selfMarks?: Record<string, number> | null;
}): Step {
  if (a.status === 'IN_PROGRESS') return 'run';
  const written = a.paper.questions.some((q) => q.kind === 'WRITTEN');
  return written && Object.keys(a.selfMarks ?? {}).length === 0 ? 'mark' : 'review';
}

/** A marks box holds free text; turn it into a whole number from 0 up to the question's marks. */
export function clampMark(raw: string, max: number): number | null {
  if (raw.trim() === '') return null;
  const n = Math.trunc(Number(raw));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : null;
}

/** The score line of a paper in the list. A choice score exists only when the paper has choice marks. */
export function paperStatusLine(p: {
  score: number | null;
  maxScore: number | null;
  choiceMarks: number;
  runningAttemptId: string | null;
}): string {
  if (p.score !== null && p.maxScore !== null && p.maxScore > 0)
    return `Best score on the choice questions: ${p.score} of ${p.maxScore}`;
  if (p.runningAttemptId) return 'In progress';
  if (p.choiceMarks === 0) return 'Written questions only: you mark your own answers';
  return 'Not attempted yet';
}

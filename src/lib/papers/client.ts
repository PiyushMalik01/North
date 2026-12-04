import { PerchError, describe, perchRequest } from '@/components/perch/api';
import type { Answers } from '@/lib/papers/logic';

export type { Answers };

export interface PaperRow {
  slug: string;
  title: string;
  source: 'NORTH_PRACTICE' | 'COLLEGE_EXAM';
  year: number | null;
  term: string | null;
  sourceUrl: string | null;
  minutes: number;
  questions: number;
  choiceMarks: number;
  writtenMarks: number;
  score: number | null;
  maxScore: number | null;
  attempts: number;
  runningAttemptId: string | null;
}

export interface PaperQuestion {
  id: string;
  position: number;
  kind: 'CHOICE' | 'WRITTEN';
  prompt: string;
  options: string[] | null;
  marks: number;
  topic: { slug: string; name: string } | null;
  answerIndex?: number | null;
  explanation?: string | null;
  rubric?: string[] | null;
}

export interface PaperMeta {
  slug: string;
  title: string;
  source: PaperRow['source'];
  year: number | null;
  term: string | null;
  sourceUrl: string | null;
  minutes: number;
  questions: PaperQuestion[];
}

export interface Attempt {
  id: string;
  status: 'IN_PROGRESS' | 'PENDING_REVIEW' | 'GRADED';
  paper: PaperMeta;
  startedAt: string;
  deadlineAt: string;
  now: string;
  submittedAt: string | null;
  answers: Answers | null;
  score?: number | null;
  maxScore?: number | null;
  timedOut?: boolean;
  selfMarks?: Record<string, number> | null;
}

export interface SubjectOption {
  slug: string;
  name: string;
}

export const attemptUrl = (id: string) => `/api/papers/attempts/${encodeURIComponent(id)}`;

export const getAttempt = (id: string, signal?: AbortSignal) =>
  perchRequest<{ attempt: Attempt }>(attemptUrl(id), { signal }).then((r) => r.attempt);

export const startAttempt = (slug: string) =>
  perchRequest<{ attempt: Attempt }>(`/api/papers/${encodeURIComponent(slug)}/attempts`, { method: 'POST' }).then(
    (r) => r.attempt
  );

export const saveAnswers = (id: string, answers: Answers) =>
  perchRequest<{ saved: { deadlineAt: string; now: string } }>(attemptUrl(id), {
    method: 'POST',
    body: { action: 'save', answers },
  }).then((r) => r.saved);

export const submitAttempt = (id: string, answers: Answers) =>
  perchRequest<{ attempt: Attempt }>(attemptUrl(id), {
    method: 'POST',
    body: { action: 'submit', answers },
  }).then((r) => r.attempt);

export const saveMarks = (id: string, marks: Record<string, number>) =>
  perchRequest<{ attempt: Attempt }>(attemptUrl(id), {
    method: 'POST',
    body: { action: 'mark', marks },
  }).then((r) => r.attempt);

/**
 * Last-chance save while the page is going away. Fire and forget: the page may be gone before the answer.
 * shortcut: browsers cap a keepalive body at 64 KB, so a very long attempt may not make it; the debounced saves cover that.
 */
export function saveOnExit(id: string, answers: Answers): void {
  void fetch(attemptUrl(id), {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save', answers }),
  }).catch(() => undefined);
}

export const statusOf = (e: unknown) => (e instanceof PerchError ? e.status : 0);

/** The sentence for a failed call. 404 and 409 get words of our own, since the server's are terse. */
export function paperError(e: unknown, what: string): string {
  const status = statusOf(e);
  if (status === 404) return 'This paper or attempt is gone, or it is not yours to open.';
  if (status === 429) return 'You have started a lot of attempts. Wait a little while, then try again.';
  return describe(e, what);
}

/** A failure worth retrying by itself: no answer, a busy server, a slow-down. */
export const retryable = (e: unknown) => {
  const s = statusOf(e);
  return s === 0 || s === 429 || s >= 500;
};

/** The failure as text plus its status, so a screen can offer "Sign in" on a 401. */
export const errorOf = (e: unknown, what: string) => ({ text: paperError(e, what), status: statusOf(e) });

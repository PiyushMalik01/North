import type { LessonFeedbackDTO } from './feedback';
import type { CheckpointResultDTO, ExplainResultDTO } from './practice';

type Saved = { ok: true; feedback: LessonFeedbackDTO } | { ok: false; message: string };

const url = (id: string) => `/api/lessons/${encodeURIComponent(id)}/feedback`;

function messageFor(status: number): string {
  if (status === 401) return 'Sign in again to answer.';
  if (status === 404) return 'This lesson is no longer available.';
  if (status === 429) return 'Too many answers. Try again in a minute.';
  if (status === 400) return 'That answer could not be saved.';
  return 'Could not save your answer. Try again.';
}

/** The caller's own answer, or null. Quiet on any failure: it only pre-fills. */
export async function getLessonFeedback(
  id: string
): Promise<{ ok: boolean; feedback: LessonFeedbackDTO | null }> {
  try {
    const res = await fetch(url(id));
    if (!res.ok) return { ok: false, feedback: null };
    const body = (await res.json()) as { feedback: LessonFeedbackDTO | null };
    return { ok: true, feedback: body.feedback };
  } catch {
    return { ok: false, feedback: null };
  }
}

export async function putLessonFeedback(
  id: string,
  helpful: boolean,
  reason?: string
): Promise<Saved> {
  try {
    const res = await fetch(url(id), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ helpful, ...(reason ? { reason } : {}) }),
    });
    if (!res.ok) return { ok: false, message: messageFor(res.status) };
    const body = (await res.json()) as { feedback: LessonFeedbackDTO };
    return { ok: true, feedback: body.feedback };
  } catch {
    return { ok: false, message: 'Could not reach North. Check your connection and try again.' };
  }
}

export type Posted<T> = { ok: true; data: T } | { ok: false; status: number; message: string };
export type StoredCheckpoint = CheckpointResultDTO;

function practiceMessage(status: number): string {
  if (status === 401) return 'Sign in again to answer.';
  if (status === 404) return 'This lesson is no longer available.';
  if (status === 409) return 'Finish the skills before this one to answer here.';
  if (status === 429) return 'Too many answers. Try again in a minute.';
  if (status === 400) return 'That answer could not be saved.';
  if (status === 503) return 'North is busy. Try again in a moment.';
  return 'Could not save your answer. Try again.';
}

async function postPractice<T>(
  id: string,
  part: 'checkpoint' | 'explain',
  body: unknown
): Promise<Posted<T>> {
  try {
    const res = await fetch(`/api/lessons/${encodeURIComponent(id)}/${part}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, status: res.status, message: practiceMessage(res.status) };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0, message: 'Could not reach North. Check your connection and try again.' };
  }
}

export const postCheckpoint = (id: string, choice: number) =>
  postPractice<CheckpointResultDTO>(id, 'checkpoint', { choice });

export const postExplain = (id: string, text: string, gotIt: boolean) =>
  postPractice<ExplainResultDTO>(id, 'explain', { text, gotIt });

/** The caller's stored checkpoint answer, or null. Quiet on failure: it only pre-fills. */
export async function getCheckpointAnswer(id: string): Promise<StoredCheckpoint | null> {
  try {
    const res = await fetch(`/api/lessons/${encodeURIComponent(id)}/checkpoint`);
    if (!res.ok) return null;
    return ((await res.json()) as { answer: StoredCheckpoint | null }).answer;
  } catch {
    return null;
  }
}

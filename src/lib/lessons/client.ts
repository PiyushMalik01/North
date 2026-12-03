import type { LessonFeedbackDTO } from './feedback';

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

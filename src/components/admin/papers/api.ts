import { messageFrom } from '@/lib/platform/sync';

export interface CallResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  message: string;
}

/** Like `adminWrite` but keeps the status and never toasts, so each screen can answer every status itself. */
export async function call<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<CallResult<T>> {
  try {
    const res = await fetch(path, {
      method, cache: 'no-store',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, status: res.status, data: null, message: await messageFrom(res, explain(res.status)) };
    return { ok: true, status: res.status, data: (await res.json()) as T, message: '' };
  } catch {
    return { ok: false, status: 0, data: null, message: 'No answer from the server. Check your connection and try again.' };
  }
}

/** The words for a status the server gave no message for. */
export function explain(status: number): string {
  if (status === 401) return 'You were signed out. Sign in again, then retry.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'That no longer exists. It may have been deleted.';
  if (status === 409) return 'Someone else changed this first.';
  if (status === 429) return 'Too many requests. Wait a minute and try again.';
  if (status === 502) return 'The AI did not answer. Try again in a moment.';
  if (status === 503) return 'The service is not available right now.';
  return `Request failed (${status}).`;
}

export type PaperSource = 'NORTH_PRACTICE' | 'COLLEGE_EXAM';

export interface PaperRow {
  id: string;
  slug: string;
  title: string;
  source: PaperSource;
  year: number | null;
  term: string | null;
  sourceUrl: string | null;
  minutes: number;
  published: boolean;
  tree: { slug: string };
  questions: number;
  attempts: number;
}

export interface TreeOption {
  slug: string;
  name: string;
  kind: string;
  nodes: { id: string; name: string; retired: boolean }[];
}

/** "North practice" or "College exam 2023 May"; a practice paper is never called an exam. */
export function sourceLabel(p: Pick<PaperRow, 'source' | 'year' | 'term'>): string {
  return p.source === 'NORTH_PRACTICE' ? 'North practice' : ['College exam', p.year, p.term].filter(Boolean).join(' ');
}

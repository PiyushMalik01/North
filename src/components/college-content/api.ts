import { call, type CallResult } from '@/components/admin/papers/api';

export { call };

export interface Fail { status: number; message: string }

/** The sentence for a failed call: the server's own for 400, 404 and 409, ours for the rest. */
export function failOf(r: CallResult<unknown>): Fail {
  const message =
    r.status === 401 ? 'You were signed out. Sign in again, then retry. What you typed is still here.'
    : r.status === 403 ? 'This page is for teachers and college admins of a verified college.'
    : r.status === 429 ? 'Too many changes in a minute. Wait a moment and try again.'
    : r.status === 503 ? 'The service is busy. Try again in a moment.'
    : r.status >= 500 ? 'Something went wrong on our side. Try again.'
    : r.message;
  return { status: r.status, message };
}

export const treesUrl = (slug: string) => `/api/colleges/${encodeURIComponent(slug)}/content/trees`;
export const papersUrl = (slug: string) => `/api/colleges/${encodeURIComponent(slug)}/content/papers`;

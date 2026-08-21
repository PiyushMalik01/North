import type { QueryKey } from '@tanstack/react-query';

/**
 * Typed fetch helpers.
 *
 * Errors carry the server's message from the shared error envelope, so a 401 or
 * a 403 ("Join this community before posting in it") surfaces something the
 * user can act on instead of a bare status code.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function toError(res: Response, fallback: string): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      error?: string;
      fields?: Record<string, string[]>;
    };
    const field = body.fields && Object.values(body.fields)[0]?.[0];
    return new ApiError(res.status, field ?? body.error ?? fallback);
  } catch {
    return new ApiError(res.status, fallback);
  }
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw await toError(res, `Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export async function apiSend<T>(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body: unknown
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await toError(res, `Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export function apiPost<T>(url: string, body: unknown): Promise<T> {
  return apiSend<T>(url, 'POST', body);
}

/** Query-key factory — structured keys keep cache invalidation predictable. */
export const qk = {
  me: ['huddle', 'me'] as QueryKey,
  communities: ['huddle', 'communities'] as QueryKey,
  feed: (community?: string) => ['huddle', 'feed', community ?? 'all'] as QueryKey,
  post: (id: string) => ['huddle', 'post', id] as QueryKey,
  threads: ['huddle', 'threads'] as QueryKey,
  messages: (threadId: string) => ['huddle', 'messages', threadId] as QueryKey,
};

let counter = 0;
/** A client-side id for optimistic-send dedupe. */
export function clientId(): string {
  counter += 1;
  return `c_${Date.now().toString(36)}_${counter}`;
}

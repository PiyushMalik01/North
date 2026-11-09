import type { QueryKey } from '@tanstack/react-query';

// The fetch helpers are shared app-wide; re-exported here for existing callers.
export { ApiError, apiGet, apiSend, apiPost } from '@/lib/api/client';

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

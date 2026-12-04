'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiSend, qk } from './client';
import type { CommunityDetailDTO } from './types';

export type Visibility = CommunityDetailDTO['visibility'];

export interface CommunityEdit {
  name?: string;
  description?: string;
  visibility?: Visibility;
  rotateCode?: true;
  restore?: true;
}

const url = (slug: string) => `/api/huddle/communities/${encodeURIComponent(slug)}`;

/** One community's header and settings. */
export function useCommunity(slug: string | undefined) {
  return useQuery({
    queryKey: qk.community(slug ?? ''),
    queryFn: () => apiGet<CommunityDetailDTO>(url(slug!)),
    enabled: !!slug,
    retry: false,
  });
}

function useRefresh(slug: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: qk.community(slug) });
    qc.invalidateQueries({ queryKey: qk.communities });
    qc.invalidateQueries({ queryKey: ['huddle', 'feed'] });
  };
}

/** The owner's or an admin's edit. */
export function useUpdateCommunity(slug: string) {
  const qc = useQueryClient();
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (edit: CommunityEdit) => apiSend<CommunityDetailDTO>(url(slug), 'PATCH', edit),
    onSuccess: (dto) => {
      qc.setQueryData(qk.community(slug), dto);
      refresh();
    },
  });
}

/** Archive: it leaves every list and takes nothing new. */
export function useArchiveCommunity(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: () => apiSend<void>(url(slug), 'DELETE'), onSuccess: refresh });
}

/** Join, with the invite code for a private community. */
export function useJoinCommunity(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (code?: string) => apiSend<void>(`${url(slug)}/membership`, 'POST', code ? { code } : undefined),
    onSuccess: refresh,
  });
}

/** The address a private community's owner shares. */
export function inviteLink(slug: string, code: string): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/huddle?community=${encodeURIComponent(slug)}&code=${encodeURIComponent(code)}`;
}

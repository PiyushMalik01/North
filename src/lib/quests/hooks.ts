'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiSend } from '@/lib/api/client';
import { useProgressStore } from '@/store/progressStore';
import type { QuestDTO, ReviewItemDTO, SubmissionCategory, SubmissionDTO } from './types';

const questsKey = ['quests'] as const;
const mySubmissionsKey = ['submissions', 'mine'] as const;
const reviewKey = (status: string) => ['review', status] as const;

export function useQuests() {
  return useQuery({ queryKey: questsKey, queryFn: () => apiGet<QuestDTO[]>('/api/quests') });
}

export function useMySubmissions() {
  return useQuery({
    queryKey: mySubmissionsKey,
    queryFn: () => apiGet<SubmissionDTO[]>('/api/submissions'),
  });
}

/** Claim an AUTO quest. The server re-checks the evidence and answers with fresh quests. */
export function useClaimQuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (questId: string) =>
      apiSend<QuestDTO[]>(`/api/quests/${questId}/claim`, 'POST', {}),
    onSuccess: (quests) => {
      qc.setQueryData(questsKey, quests);
      // XP, level and streak changed on the server; re-read them for the top bar.
      const store = useProgressStore.getState();
      if (store.ownerId) void store.hydrate(store.ownerId);
    },
  });
}

export interface ProofInput {
  category: SubmissionCategory;
  questId?: string;
  title: string;
  url: string;
  description: string;
}

export function useSubmitProof() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProofInput) => apiSend<SubmissionDTO>('/api/submissions', 'POST', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: questsKey });
      void qc.invalidateQueries({ queryKey: mySubmissionsKey });
    },
  });
}

export function useReviewQueue(status: 'PENDING' | 'APPROVED' | 'REJECTED') {
  return useQuery({
    queryKey: reviewKey(status),
    queryFn: () => apiGet<ReviewItemDTO[]>(`/api/review/submissions?status=${status}`),
  });
}

export function useDecide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; decision: 'approve' | 'reject'; note?: string }) =>
      apiSend<ReviewItemDTO[]>(`/api/review/submissions/${vars.id}`, 'POST', {
        decision: vars.decision,
        note: vars.note,
      }),
    onSuccess: (pending) => {
      qc.setQueryData(reviewKey('PENDING'), pending);
      void qc.invalidateQueries({ queryKey: ['review'] });
    },
  });
}

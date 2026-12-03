'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiSend } from '@/lib/huddle/client';
import type { ReviewItemDTO, SubmissionCategory, SubmissionDTO } from './types';

const mySubmissionsKey = ['submissions', 'mine'] as const;
const reviewKey = (status: string) => ['review', status] as const;

export function useMySubmissions() {
  return useQuery({
    queryKey: mySubmissionsKey,
    queryFn: () => apiGet<SubmissionDTO[]>('/api/submissions'),
  });
}

export interface ProofInput {
  category: SubmissionCategory;
  title: string;
  url: string;
  description: string;
}

export function useSubmitProof() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProofInput) => apiSend<SubmissionDTO>('/api/submissions', 'POST', input),
    onSuccess: () => {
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

'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { apiGet, apiSend } from '@/lib/huddle/client';
import { summarize, type GpaSummary } from './grades';
import type { AcademicsSnapshot, ResourceDTO, SubjectDTO } from './types';

export const academicsKey: QueryKey = ['academics'];
const adminResourcesKey: QueryKey = ['admin', 'academic-resources'];

export function useAcademics() {
  return useQuery({
    queryKey: academicsKey,
    queryFn: () => apiGet<AcademicsSnapshot>('/api/academics'),
    staleTime: 30_000,
  });
}

type Method = 'POST' | 'PATCH' | 'DELETE';

/**
 * Every academics write returns the full snapshot, so a mutation simply
 * replaces the cache: no hand-written merge logic to drift out of sync.
 */
export function useAcademicsMutation<V>(
  request: (vars: V) => { url: string; method: Method; body?: unknown }
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => {
      const { url, method, body } = request(vars);
      return apiSend<AcademicsSnapshot>(url, method, body ?? {});
    },
    onSuccess: (snapshot) => qc.setQueryData(academicsKey, snapshot),
  });
}

export interface SemesterView {
  current: AcademicsSnapshot['semesters'][number] | null;
  currentSubjects: SubjectDTO[];
  sgpa: GpaSummary;
  cgpa: GpaSummary;
}

/** Derived figures every academics surface shows the same way. */
export function useSemesterView(data: AcademicsSnapshot | undefined): SemesterView {
  return useMemo(() => {
    const semesters = data?.semesters ?? [];
    const subjects = data?.subjects ?? [];
    const current = semesters.find((s) => s.isCurrent) ?? semesters[semesters.length - 1] ?? null;
    const currentSubjects = current ? subjects.filter((s) => s.semesterId === current.id) : [];
    return {
      current,
      currentSubjects,
      sgpa: summarize(currentSubjects),
      cgpa: summarize(subjects),
    };
  }, [data]);
}

/* ── admin ─────────────────────────────────────────────────────────────────── */

export function useAdminResources() {
  return useQuery({
    queryKey: adminResourcesKey,
    queryFn: () => apiGet<ResourceDTO[]>('/api/admin/academic-resources'),
  });
}

export function useAdminResourceMutation<V>(
  request: (vars: V) => { url: string; method: Method; body?: unknown }
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => {
      const { url, method, body } = request(vars);
      return apiSend<ResourceDTO[]>(url, method, body ?? {});
    },
    onSuccess: (list) => {
      qc.setQueryData(adminResourcesKey, list);
      // Students' matched papers change with the catalog.
      void qc.invalidateQueries({ queryKey: academicsKey });
    },
  });
}

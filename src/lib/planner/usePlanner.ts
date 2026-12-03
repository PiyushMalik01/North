'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { messageFrom } from '@/lib/platform/sync';
import type { Timetable } from './timetable';
import type { LifePlan } from './life';

export const TIMETABLE_KEY = ['planner', 'timetable'] as const;
export const LIFE_KEY = ['planner', 'life'] as const;

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(await messageFrom(res, 'That did not save. Try again.'));
  return (await res.json()) as T;
}

export function useTimetable() {
  return useQuery({
    queryKey: TIMETABLE_KEY,
    queryFn: () => send<Timetable>('/api/planner/timetable', 'GET'),
    staleTime: 30_000,
  });
}

/** Writes that answer with the new timetable put it straight into the cache. */
function useTimetableWrite<V>(fn: (v: V) => Promise<Timetable>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (t) => {
      qc.setQueryData(TIMETABLE_KEY, t);
      void qc.invalidateQueries({ queryKey: LIFE_KEY });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'That did not save.'),
  });
}

export const useTickBlock = () =>
  useTimetableWrite((v: { day: string; nodeId: string; done: boolean }) =>
    send<Timetable>('/api/planner/sessions', 'POST', v)
  );

export const useSaveMinutes = () =>
  useTimetableWrite((minutes: number[]) =>
    send<Timetable>('/api/planner/timetable', 'PUT', { minutes })
  );

export function useLifePlan() {
  return useQuery({
    queryKey: LIFE_KEY,
    queryFn: () => send<LifePlan>('/api/planner/life', 'GET'),
    staleTime: 30_000,
  });
}

function useLifeWrite<V>(fn: (v: V) => Promise<LifePlan>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (p) => qc.setQueryData(LIFE_KEY, p),
    onError: (err) => toast.error(err instanceof Error ? err.message : 'That did not save.'),
  });
}

export const useAddCheckpoint = () =>
  useLifeWrite((v: { horizon: string; day: string; title: string }) =>
    send<LifePlan>('/api/planner/checkpoints', 'POST', v)
  );

export const useToggleCheckpoint = () =>
  useLifeWrite((v: { id: string; done: boolean }) =>
    send<LifePlan>(`/api/planner/checkpoints/${v.id}`, 'PATCH', { done: v.done })
  );

export const useDeleteCheckpoint = () =>
  useLifeWrite((id: string) => send<LifePlan>(`/api/planner/checkpoints/${id}`, 'DELETE'));

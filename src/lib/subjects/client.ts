'use client';

import { useCallback, useRef, useState } from 'react';
import { PerchError, describe, perchRequest, useLoad } from '@/components/perch/api';
import { atCap, nextSlugs } from '@/lib/subjects/logic';
import type { SubjectSummary } from '@/lib/subjects/service';

const URL = '/api/subjects';
interface Reply {
  ok: boolean;
  subjects: SubjectSummary[];
}

/** What a failed save says. 400 at the cap and 404 use the server's own sentence via `describe`. */
export interface SaveProblem {
  message: string;
  signIn: boolean;
}

/**
 * The learner's subjects. Follow and unfollow are shown at once and saved one request at a time,
 * always sending the latest intended list, so two quick clicks cannot undo each other and a late
 * answer cannot overwrite a newer choice. A failure rolls back to the last list the server confirmed.
 */
export function useSubjects() {
  const { data, error, loading, reload } = useLoad<Reply>(URL);
  const [confirmed, setConfirmed] = useState<SubjectSummary[] | null>(null);
  const [intent, setIntent] = useState<string[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const want = useRef<string[] | null>(null);
  const server = useRef<string[]>([]);
  const sending = useRef(false);

  const subjects = confirmed ?? data?.subjects ?? null;
  const base = subjects?.filter((s) => s.followed).map((s) => s.slug) ?? [];
  server.current = base;
  const followed = intent ?? base;

  const drain = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (want.current && want.current.join() !== server.current.join()) {
        const sent = want.current;
        try {
          const res = await perchRequest<Reply>(URL, { method: 'PUT', body: { slugs: sent } });
          server.current = res.subjects.filter((s) => s.followed).map((s) => s.slug);
          setConfirmed(res.subjects);
        } catch (e) {
          // A newer intent is a full list that stands alone: send it, and roll back only if it fails too.
          if (want.current !== sent) continue;
          want.current = null;
          setIntent(null);
          setProblem({ message: describe(e, 'save your subjects'), signIn: e instanceof PerchError && e.status === 401 });
          // A 404 means the list changed under us: show what the server has now.
          if (e instanceof PerchError && e.status === 404) {
            setRefreshing(true);
            await perchRequest<Reply>(URL)
              .then((r) => setConfirmed(r.subjects))
              .catch(() => undefined)
              .finally(() => setRefreshing(false));
          }
          return;
        }
      }
      if (want.current && want.current.join() === server.current.join()) {
        want.current = null;
        setIntent(null);
      }
    } finally {
      sending.current = false;
    }
  }, []);

  const setFollow = useCallback(
    (slug: string, follow: boolean) => {
      const current = want.current ?? server.current;
      if (follow && atCap(current.length) && !current.includes(slug)) return;
      const next = nextSlugs(current, slug, follow);
      want.current = next;
      setIntent(next);
      setProblem(null);
      void drain();
    },
    [drain]
  );

  return { refreshing, subjects, followed, loading, error, reload, problem, setFollow, dismiss: () => setProblem(null) };
}

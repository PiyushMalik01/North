'use client';

import { useEffect, useState } from 'react';
import type { MeResponse } from '@/lib/college-content/logic';

export type Loaded<T> =
  | { s: 'loading' }
  | { s: 'none' }
  | { s: 'error'; message: string }
  | { s: 'ready'; college: { name: string; slug: string }; data: T };

/** Loads the signed-in member's college, then `path` under /api/colleges/<slug>/. */
export function useCollegeData<T>(path: string): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ s: 'loading' });
  useEffect(() => {
    let live = true;
    void (async () => {
      const me = await fetch('/api/colleges/me', { cache: 'no-store' });
      const m = me.ok ? ((await me.json()) as MeResponse).member : null;
      if (!m || m.status !== 'ACTIVE') return live && setState({ s: 'none' });
      const res = await fetch(`/api/colleges/${m.college.slug}/${path}`, { cache: 'no-store' });
      if (!live) return;
      if (res.status === 404)
        return setState({ s: 'error', message: 'That subject is not in your college library.' });
      if (!res.ok)
        return setState({ s: 'error', message: `Could not load the library (${res.status}).` });
      setState({ s: 'ready', college: m.college, data: (await res.json()) as T });
    })().catch(
      () =>
        live && setState({ s: 'error', message: 'Could not reach North. Check your connection.' })
    );
    return () => {
      live = false;
    };
  }, [path]);
  return state;
}

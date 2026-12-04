'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { describe, perchRequest, useLoad } from '@/components/perch/api';

interface Read<P, T> {
  items: (page: P) => T[];
  next: (page: P) => string | null;
}

/**
 * A keyset-paged list. The first page belongs to `url` (useLoad drops answers to an older url);
 * later pages and local patches belong to the url that asked for them, so a filter switch
 * never shows or appends the old list.
 */
export function usePaged<P, T>(url: string, read: Read<P, T>, keyOf: (item: T) => string) {
  const first = useLoad<P>(url);
  const [more, setMore] = useState<{ url: string; items: T[]; next: string | null } | null>(null);
  const [patches, setPatches] = useState<{ url: string; map: Record<string, Partial<T>> } | null>(null);
  const [busy, setBusy] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const current = useRef(url);
  const fetching = useRef(false);
  useEffect(() => {
    current.current = url;
    fetching.current = false;
    setBusy(false);
    setMoreError(null);
  }, [url]);

  const extra = more?.url === url ? more : null;
  const map = patches?.url === url ? patches.map : null;
  const items = useMemo(() => {
    const all = [...(first.data ? read.items(first.data) : []), ...(extra?.items ?? [])];
    return map ? all.map((i) => ({ ...i, ...map[keyOf(i)] })) : all;
    // read and keyOf are module-level functions of the caller
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first.data, extra, map]);
  const next = extra ? extra.next : first.data ? read.next(first.data) : null;

  const loadMore = useCallback(async () => {
    if (!next || fetching.current) return;
    fetching.current = true;
    const asked = url;
    setBusy(true);
    setMoreError(null);
    try {
      const page = await perchRequest<P>(`${url}${url.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(next)}`);
      if (current.current !== asked) return;
      setMore((m) => ({ url: asked, items: [...(m?.url === asked ? m.items : []), ...read.items(page)], next: read.next(page) }));
    } catch (e) {
      if (current.current === asked) setMoreError(describe(e, 'load more'));
    } finally {
      if (current.current === asked) {
        fetching.current = false;
        setBusy(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, url]);

  const patch = useCallback(
    (key: string, change: Partial<T>) =>
      setPatches((p) => ({ url, map: { ...(p?.url === url ? p.map : {}), [key]: { ...(p?.url === url ? p.map[key] : {}), ...change } } })),
    [url]
  );
  const { reload: reloadFirst } = first;
  const reload = useCallback(() => {
    setMore(null);
    setPatches(null);
    reloadFirst();
  }, [reloadFirst]);

  return { items, loading: first.loading, error: first.error, hasData: !!first.data, next, busy, moreError, loadMore, patch, reload };
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminTree } from '@/lib/skills/admin';
import { scopeOf } from '@/lib/college-content/logic';
import { call, failOf, treesUrl, type Fail } from './api';

/**
 * A college's own subject trees. One write at a time (a second click while one
 * runs does nothing), every write is one POST and the list is replaced by the
 * answer. An answer that arrives after the screen is gone is dropped; mount it
 * with `key` so a second subject starts clean.
 */
export function useCollegeTrees(collegeSlug: string, onStatus: (status: number) => void) {
  const [trees, setTrees] = useState<AdminTree[] | null>(null);
  const [loadFail, setLoadFail] = useState<Fail | null>(null);
  const [fail, setFail] = useState<(Fail & { scope: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  const url = treesUrl(collegeSlug);

  const load = useCallback(async () => {
    const r = await call<{ trees: AdminTree[] }>(url, 'GET');
    if (!alive.current) return;
    if (r.data) { setTrees(r.data.trees); setLoadFail(null); } else { setLoadFail(failOf(r)); onStatus(r.status); }
  }, [url, onStatus]);

  useEffect(() => {
    alive.current = true;
    const t = setTimeout(() => void load(), 0);
    return () => { alive.current = false; clearTimeout(t); };
  }, [load]);

  /** Send one body. Returns the answer, or null when it failed or another write was running. */
  const write = useCallback(async <T,>(body: unknown): Promise<T | null> => {
    if (lock.current) return null;
    lock.current = true;
    setBusy(true); setFail(null);
    const r = await call<T>(url, 'POST', body);
    lock.current = false;
    if (!alive.current) return null;
    setBusy(false);
    if (r.data) return r.data;
    setFail({ ...failOf(r), scope: scopeOf(body) });
    onStatus(r.status);
    // Gone or changed by someone else: show what is there now.
    if (r.status === 404 || r.status === 409) void load();
    return null;
  }, [url, onStatus, load]);

  /** One operation; true when it was applied. */
  const op = useCallback(async (body: unknown) => {
    const d = await write<{ trees: AdminTree[] }>(body);
    if (d && alive.current) setTrees(d.trees);
    return d !== null;
  }, [write]);

  const create = useCallback(async (body: unknown) => (await write<{ tree: AdminTree }>(body))?.tree ?? null, [write]);

  const failIn = useCallback((scope: string) => (fail?.scope === scope ? fail : null), [fail]);
  return { trees, loadFail, fail, failIn, busy, op, create, reload: load };
}

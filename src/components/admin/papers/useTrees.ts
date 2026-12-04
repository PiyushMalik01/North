'use client';

import { useEffect, useState } from 'react';
import { call, type TreeOption } from './api';

/** Subject trees and their topics. The admin skills route is the only admin read that lists a tree's nodes. */
export function useTrees() {
  const [trees, setTrees] = useState<TreeOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void call<{ trees: TreeOption[] }>('/api/admin/skills', 'GET').then((r) => {
      if (!live) return;
      if (r.data) setTrees(r.data.trees.filter((t) => t.kind === 'SUBJECT'));
      else setError(r.message);
    });
    return () => { live = false; };
  }, []);
  return { trees, error };
}

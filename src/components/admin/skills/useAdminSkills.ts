'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminWrite } from '@/lib/admin/client';
import type { AdminTree } from '@/lib/skills/admin';
import type { AdminSkillMutation } from '@/lib/skills/admin-schemas';

/**
 * The admin view of the skill trees.
 *
 * Server first: a change is sent, and the screen shows the trees the server
 * sends back. Nothing is applied locally in the hope that it will be accepted,
 * so the editor can never show a tree the database does not hold.
 */
export function useAdminSkills() {
  const [trees, setTrees] = useState<AdminTree[] | null>(null);
  const [failed, setFailed] = useState(false);
  // Replies can land out of order. Only the newest request may set the trees.
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const res = await fetch('/api/admin/skills');
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { trees: AdminTree[] };
      if (mine !== latest.current) return;
      setTrees(body.trees);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // Loading on mount: the state is set once the response arrives.
    void load();
  }, [load]);

  /** Send one change. Resolves to the id it touched, or null if it was refused. */
  const mutate = useCallback(async (mutation: AdminSkillMutation): Promise<string | null> => {
    const mine = ++latest.current;
    const body = await adminWrite<{ id: string; trees: AdminTree[] }>(
      '/api/admin/skills',
      mutation,
      'POST'
    );
    if (!body) return null; // adminWrite already toasted the reason
    if (mine === latest.current) setTrees(body.trees);
    return body.id;
  }, []);

  return { trees, failed, reload: load, mutate };
}

export type MutateSkills = ReturnType<typeof useAdminSkills>['mutate'];

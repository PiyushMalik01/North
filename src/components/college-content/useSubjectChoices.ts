'use client';

import { useEffect, useState } from 'react';
import type { TreeOption } from '@/components/admin/papers/api';
import type { SkillTreeDTO } from '@/lib/skills/types';
import type { AdminTree } from '@/lib/skills/admin';
import type { SubjectSummary } from '@/lib/subjects/service';
import { call, failOf, treesUrl } from './api';

/**
 * The subjects a college paper may sit in: the platform's published subjects
 * (names from /api/subjects, topics from the subject trees) and this college's
 * own published ones. The server checks the choice again.
 */
export function useSubjectChoices(collegeSlug: string, onStatus: (status: number) => void) {
  const [state, setState] = useState<{ trees: TreeOption[] | null; choices: TreeOption[] | null; error: string | null }>({ trees: null, choices: null, error: null });
  useEffect(() => {
    let live = true;
    void Promise.all([
      call<{ subjects: SubjectSummary[] }>('/api/subjects', 'GET'),
      call<{ trees: SkillTreeDTO[] }>('/api/skills/trees?kind=subject', 'GET'),
      call<{ trees: AdminTree[] }>(treesUrl(collegeSlug), 'GET'),
    ]).then(([subjects, skills, own]) => {
      if (!live) return;
      const bad = [subjects, skills, own].find((r) => !r.data);
      if (bad) { onStatus(bad.status); return setState({ trees: null, choices: null, error: failOf(bad).message }); }
      const platform = new Set(subjects.data!.subjects.filter((s) => s.owner === 'platform').map((s) => s.slug));
      const opt = (t: { slug: string; name: string; nodes: { id: string; name: string; retired?: boolean }[] }): TreeOption =>
        ({ slug: t.slug, name: t.name, kind: 'subject', nodes: t.nodes.map((n) => ({ id: n.id, name: n.name, retired: n.retired ?? false })) });
      const ownTrees = own.data!.trees;
      const mine = ownTrees.map(opt);
      const theirs = skills.data!.trees.filter((t) => platform.has(t.slug)).map(opt);
      // Every own tree resolves topics (an existing paper may sit in one since unpublished); only published ones can be chosen.
      setState({ trees: [...theirs, ...mine], choices: [...theirs, ...ownTrees.filter((t) => t.published).map(opt)], error: null });
    });
    return () => { live = false; };
  }, [collegeSlug, onStatus]);
  return state;
}

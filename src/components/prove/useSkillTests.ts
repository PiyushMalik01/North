'use client';

import { useCallback, useEffect, useState } from 'react';
import { readAssessmentSummary } from '@/lib/platform/sync';
import type { AssessmentSummary } from '@/lib/assessments/types';

export type SummaryEntry =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; summary: AssessmentSummary };

/** The test summary of each skill, read in parallel. A failed row can be retried on its own. */
export function useSkillTests(slugs: string[]) {
  const [entries, setEntries] = useState<Record<string, SummaryEntry>>({});
  const key = slugs.join(',');

  const load = useCallback((slug: string) => {
    void readAssessmentSummary(slug).then((out) =>
      setEntries((e) => ({
        ...e,
        [slug]: out.ok ? { status: 'ready', summary: out.value } : { status: 'error' },
      }))
    );
  }, []);

  useEffect(() => {
    for (const slug of key ? key.split(',') : []) load(slug);
  }, [key, load]);

  const retry = (slug: string) => {
    setEntries((e) => ({ ...e, [slug]: { status: 'loading' } }));
    load(slug);
  };

  return { entries, retry };
}

'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PaperEditorView } from '@/components/admin/papers/PaperEditor';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import type { StaffCollege } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import { collegePapersConfig } from './papersConfig';
import { StaffGate } from './StaffGate';
import { useSubjectChoices } from './useSubjectChoices';

function Screen({ id, college, onStatus }: { id?: string; college: StaffCollege; onStatus: (status: number) => void }) {
  const [signedOut, setSignedOut] = useState(false);
  const status = useCallback((s: number) => { if (s === 401) setSignedOut(true); onStatus(s); }, [onStatus]);
  const config = useMemo(() => collegePapersConfig(college, status), [college, status]);
  const { trees, choices, error } = useSubjectChoices(college.slug, status);
  return (
    <Page>
      <PageHeader zone="huddle" title={id ? 'Edit past paper' : 'New past paper'} lead="A paper is visible to verified members of your college only when it is published." />
      <Link href={ROUTES.HUDDLE_COLLEGE_CONTENT} className="mb-3.5 inline-flex min-h-11 items-center gap-1.5 self-start text-[13px] font-bold text-[var(--ink)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
        <ArrowLeft size={14} /> Back to college content
      </Link>
      {signedOut && <ErrorNote fail={{ status: 401, message: 'You were signed out. Sign in again, then retry.' }} />}
      <Panel><PaperEditorView key={id ?? 'new'} id={id} trees={trees} choices={choices} treeError={error} config={config} /></Panel>
    </Page>
  );
}

/** Create (no id) or edit a college's past paper. */
export function CollegePaperScreen({ id }: { id?: string }) {
  return <StaffGate>{(c) => <Screen key={id ?? 'new'} id={id} {...c} />}</StaffGate>;
}

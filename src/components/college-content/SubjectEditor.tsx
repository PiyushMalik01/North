'use client';

import Link from 'next/link';
import { ArrowLeft, BookX } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Chip } from '@/components/app/ui/Chip';
import { ROUTES } from '@/constants';
import { ErrorNote } from './ErrorNote';
import { StaffGate } from './StaffGate';
import { SubjectDetails } from './SubjectDetails';
import { TopicsPanel } from './TopicsPanel';
import { UnitsPanel } from './UnitsPanel';
import { btnPrimary } from './ui';
import { useCollegeTrees } from './useCollegeTrees';

function Editor({ id, collegeSlug, onStatus }: { id: string; collegeSlug: string; onStatus: (status: number) => void }) {
  const { trees, loadFail, failIn, busy, op, reload } = useCollegeTrees(collegeSlug, onStatus);
  const tree = trees?.find((t) => t.id === id);
  const back = (
    <Link href={ROUTES.HUDDLE_COLLEGE_CONTENT} className="mb-3.5 inline-flex min-h-11 items-center gap-1.5 self-start text-[13px] font-bold text-[var(--ink)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
      <ArrowLeft size={14} /> Back to college content
    </Link>
  );

  if (!trees) {
    return (
      <Page>
        <PageHeader zone="huddle" title="Subject" lead="Edit one of your college's subjects." />
        {back}
        {loadFail ? (<><ErrorNote fail={loadFail} /><button type="button" className={btnPrimary} onClick={() => void reload()}>Try again</button></>)
          : <div role="status" aria-label="Loading" className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)]" />}
      </Page>
    );
  }
  if (!tree) return <Page>{back}<EmptyState icon={BookX} title="This subject was not found" body="It may have been removed, or it belongs to another college." action={{ label: 'Back to college content', href: ROUTES.HUDDLE_COLLEGE_CONTENT }} /></Page>;

  return (
    <Page>
      <PageHeader zone="huddle" title={tree.name} lead="Edit this subject, its units and its topics. The details form saves with Save details. Units, topics, prerequisites, retiring and publishing save as soon as you use them." actions={<Chip>{tree.published ? 'Published' : 'Draft'}</Chip>} />
      {back}
      <ErrorNote fail={loadFail} />
      <div className="grid gap-3.5">
        <SubjectDetails key={`${tree.name}|${tree.description}`} tree={tree} busy={busy} op={op} failIn={failIn} />
        <UnitsPanel tree={tree} busy={busy} op={op} failIn={failIn} />
        <TopicsPanel tree={tree} busy={busy} op={op} failIn={failIn} />
      </div>
    </Page>
  );
}

/** Edit one subject of the college. */
export function SubjectEditor({ id }: { id: string }) {
  return <StaffGate>{({ college, onStatus }) => <Editor key={id} id={id} collegeSlug={college.slug} onStatus={onStatus} />}</StaffGate>;
}

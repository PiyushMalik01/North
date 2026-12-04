'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { liveTopics } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import { NewSubjectForm } from './NewSubjectForm';
import { btnPrimary } from './ui';
import { useCollegeTrees } from './useCollegeTrees';

/** The college's subjects, with a way to add one. */
export function SubjectList({ collegeSlug, onStatus }: { collegeSlug: string; onStatus: (status: number) => void }) {
  const { trees, loadFail, fail, busy, create, reload } = useCollegeTrees(collegeSlug, onStatus);
  const [adding, setAdding] = useState(false);

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 text-[13px] text-[var(--ink-2)]">A published subject is visible to verified members of your college only. It needs at least one topic.</p>
        {!adding && <button type="button" className={btnPrimary} onClick={() => setAdding(true)}><Plus size={14} /> New subject</button>}
      </div>
      <ErrorNote fail={fail ?? loadFail} />
      {adding && <NewSubjectForm collegeSlug={collegeSlug} busy={busy} create={create} onCancel={() => setAdding(false)} />}
      {!trees && !loadFail && <div role="status" aria-label="Loading subjects" className="mt-4 h-24 animate-pulse rounded-[18px] bg-[var(--panel-2)]" />}
      {loadFail && <button type="button" className={btnPrimary} onClick={() => void reload()}>Try again</button>}
      {trees && trees.length === 0 && !adding && (
        <EmptyState size="inline" icon={BookOpen} title="No subjects yet" body="Add your first subject, then its units and topics." className="mt-4" />
      )}
      {trees && trees.length > 0 && (
        <ul className="mt-4 grid gap-2.5">
          {trees.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-[var(--panel-2)] p-3.5">
              <div className="min-w-0">
                <Link href={`${ROUTES.HUDDLE_COLLEGE_CONTENT}/subjects/${t.id}`} className="break-words text-[14px] font-bold text-[var(--ink)] underline-offset-2 hover:underline focus-visible:underline">{t.name}</Link>
                <p className="break-all text-[12px] text-[var(--ink-2)]">{t.slug}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Chip variant={t.published ? 'solid' : 'quiet'} hue="green">{t.published ? 'Published' : 'Draft'}</Chip>
                <Chip>{liveTopics(t).length} topics</Chip>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

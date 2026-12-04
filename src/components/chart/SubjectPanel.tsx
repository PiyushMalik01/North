'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { ROUTES } from '@/constants';
import type { SubjectSummary } from '@/lib/subjects/service';
import { SubjectTopics, type TopicsSource } from './SubjectTopics';

const BTN =
  'inline-flex min-h-11 items-center justify-center rounded-full px-4 text-[13px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-50';
const SOLID = 'bg-[var(--active)] text-[var(--active-fg)]';
const OUTLINE = 'bg-[var(--panel-2)] text-[var(--ink)]';

interface Props {
  subject: SubjectSummary;
  followed: boolean;
  /** Follow is blocked, with the reason. */
  blocked: string | null;
  onFollow: (slug: string, follow: boolean) => void;
  topics: TopicsSource;
}

export function SubjectPanel({ subject: s, followed, blocked, onFollow, topics }: Props) {
  const [open, setOpen] = useState(false);
  const q = `?tree=${encodeURIComponent(s.slug)}`;
  const reason = !followed && blocked ? `follow-block-${s.slug}` : undefined;
  return (
    <Panel as="li" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <PanelTitle className="break-words">{s.name}</PanelTitle>
          <p className="mt-0.5 text-[12px] text-[var(--ink-2)]">{s.category}</p>
        </div>
        {s.owner === 'college' && <Chip>From your college</Chip>}
      </div>
      {followed && (
        <Meter label="Topics cleared" caption={`${s.passed} of ${s.topics}`} value={s.topics ? (s.passed / s.topics) * 100 : 0} />
      )}
      <div className="flex flex-wrap gap-2">
        {followed ? (
          <>
            <button type="button" className={`${BTN} ${OUTLINE}`} aria-expanded={open} aria-controls={`topics-${s.slug}`} aria-label={`Topics of ${s.name}`} onClick={() => setOpen(!open)}>
              Topics
            </button>
            <Link className={`${BTN} ${OUTLINE}`} href={`${ROUTES.CHART_PYQS}${q}`} aria-label={`Past papers for ${s.name}`}>Past papers</Link>
            <Link className={`${BTN} ${OUTLINE}`} href={`${ROUTES.CHART_MOCK}${q}`} aria-label={`Mock exams for ${s.name}`}>Mock exams</Link>
            <button type="button" className={`${BTN} ${OUTLINE}`} aria-label={`Unfollow ${s.name}`} onClick={() => onFollow(s.slug, false)}>Unfollow</button>
          </>
        ) : (
          <button type="button" className={`${BTN} ${SOLID}`} disabled={!!blocked} aria-describedby={reason} aria-label={`Follow ${s.name}`} onClick={() => onFollow(s.slug, true)}>
            Follow
          </button>
        )}
      </div>
      {reason && <p id={reason} className="text-[12px] text-[var(--ink-2)]">{blocked}</p>}
      {followed && (
        <div id={`topics-${s.slug}`} hidden={!open}>
          {open && <SubjectTopics slug={s.slug} source={topics} />}
        </div>
      )}
    </Panel>
  );
}

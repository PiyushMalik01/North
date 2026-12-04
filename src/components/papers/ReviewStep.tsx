'use client';

import Link from 'next/link';
import { Page } from '@/components/app/ui/Page';
import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { ROUTES } from '@/constants';
import type { Attempt } from '@/lib/papers/client';
import { BUTTON_PRIMARY, BUTTON_QUIET, BackLink, PlainText, sourceLabel } from './parts';
import { Key, letter } from './QuestionList';

export function ReviewStep({ attempt: a, onMark }: { attempt: Attempt; onMark: () => void }) {
  const qs = a.paper.questions;
  const written = qs.filter((q) => q.kind === 'WRITTEN');
  const marked = Object.keys(a.selfMarks ?? {}).length > 0;
  const writtenMax = written.reduce((n, q) => n + q.marks, 0);
  const writtenGot = written.reduce((n, q) => n + (a.selfMarks?.[q.id] ?? 0), 0);

  return (
    <Page>
      <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
      <h1 className="break-words text-[22px] font-extrabold text-[var(--ink)]">{a.paper.title}</h1>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">{sourceLabel(a.paper)}</p>
      <Panel className="my-4" radius={18}>
        {a.timedOut && <p className="mb-2 text-[13px] font-bold text-[var(--ink)]">Time ran out, so your saved answers were handed in for you.</p>}
        {(a.maxScore ?? 0) > 0 ? (
          <>
            <p className="text-[26px] font-extrabold text-[var(--ink)]">{`${a.score ?? 0} of ${a.maxScore}`}</p>
            <p className="text-[13px] text-[var(--ink-2)]">on the multiple choice questions</p>
          </>
        ) : (
          <p className="text-[13.5px] font-bold text-[var(--ink)]">This paper has only written questions, so there is no automatic score.</p>
        )}
        {written.length > 0 && (
          <p className="mt-2 text-[13.5px] text-[var(--ink)]">
            {marked ? `Written answers, marked by you: ${writtenGot} of ${writtenMax}` : `Written answers: not marked yet (${writtenMax} marks)`}
          </p>
        )}
      </Panel>
      <ol className="flex flex-col gap-3.5">
        {qs.map((q, i) => {
          const mine = a.answers?.[q.id];
          const right = q.kind === 'CHOICE' && mine === q.answerIndex;
          const options = q.options ?? [];
          return (
            <Panel as="li" key={q.id} radius={18}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-extrabold text-[var(--ink)]">{`Question ${i + 1}`}</span>
                <Chip>{`${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}</Chip>
                {q.kind === 'CHOICE' ? (
                  <Chip variant={right ? 'solid' : 'quiet'} hue={right ? 'mint' : 'salmon'}>{right ? 'Right' : 'Not right'}</Chip>
                ) : (
                  <Chip>{marked ? `${a.selfMarks?.[q.id] ?? 0} of ${q.marks} by you` : 'Not marked yet'}</Chip>
                )}
              </div>
              <PlainText className="mt-1.5 text-[14px] text-[var(--ink)]">{q.prompt}</PlainText>
              <PlainText className="mt-2 text-[13.5px] text-[var(--ink-2)]">
                {q.kind === 'CHOICE'
                  ? typeof mine === 'number'
                    ? `Your answer: ${letter(mine)}. ${options[mine] ?? ''}`
                    : 'You did not answer this.'
                  : typeof mine === 'string' && mine.trim()
                    ? `Your answer: ${mine}`
                    : 'You did not answer this.'}
              </PlainText>
              <Key q={q} />
            </Panel>
          );
        })}
      </ol>
      <div className="mt-5 flex flex-wrap gap-2">
        {written.length > 0 && !marked && (
          <button type="button" onClick={onMark} className={BUTTON_PRIMARY}>
            Mark my written answers
          </button>
        )}
        <Link href={`${ROUTES.CHART_PYQS}/${a.paper.slug}`} className={BUTTON_QUIET}>
          Back to the paper
        </Link>
        <Link href={ROUTES.CHART_PYQS} className={BUTTON_QUIET}>
          All past papers
        </Link>
      </div>
    </Page>
  );
}

'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Eye, Play, Printer } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Chip } from '@/components/app/ui/Chip';
import { PerchError, describe, perchRequest, useLoad } from '@/components/perch/api';
import { ROUTES } from '@/constants';
import { errorOf, startAttempt, type PaperMeta } from '@/lib/papers/client';
import { BUTTON_PRIMARY, BUTTON_QUIET, BackLink, LoadFailed, Notice, Skeleton, sourceLabel } from './parts';
import { QuestionList } from './QuestionList';

export default function PaperScreen({ slug }: { slug: string }) {
  const router = useRouter();
  const url = `/api/papers/${encodeURIComponent(slug)}`;
  const paper = useLoad<{ paper: PaperMeta }>(url);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<{ text: string; status: number } | null>(null);
  const [keys, setKeys] = useState<PaperMeta | null>(null);
  const [keysBusy, setKeysBusy] = useState(false);
  const [keysNote, setKeysNote] = useState<{ text: string; status: number; blocked: boolean } | null>(null);
  const startLock = useRef(false);
  const keysLock = useRef(false);

  async function start() {
    if (startLock.current) return;
    startLock.current = true;
    setStarting(true);
    setStartError(null);
    try {
      const a = await startAttempt(slug);
      // Stay "starting" while the next page loads, so a third click cannot start another.
      router.push(`${ROUTES.CHART_PYQ_ATTEMPT}/${a.id}`);
    } catch (e) {
      startLock.current = false;
      setStarting(false);
      setStartError(errorOf(e, 'start the attempt'));
    }
  }

  async function showSolutions() {
    if (keysLock.current) return;
    keysLock.current = true;
    setKeysBusy(true);
    setKeysNote(null);
    try {
      setKeys((await perchRequest<{ paper: PaperMeta }>(`${url}?solutions=1`)).paper);
    } catch (e) {
      const blocked = e instanceof PerchError && e.status === 409;
      setKeysNote({
        ...(blocked
          ? { text: 'Solutions open after the running attempt is handed in.', status: 409 }
          : errorOf(e, 'load the solutions')),
        blocked,
      });
    } finally {
      keysLock.current = false;
      setKeysBusy(false);
    }
  }

  if (paper.error)
    return (
      <Page>
        <LoadFailed message={describe(paper.error, 'load this paper')} status={paper.error.status} onRetry={paper.reload} />
        <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
      </Page>
    );
  const p = keys ?? paper.data?.paper;
  if (!p) return <Page><Skeleton /></Page>;

  return (
    <Page>
      <div className="print:hidden">
        <PageHeader zone="chart" title={<span className="break-words">{p.title}</span>} lead={`${sourceLabel(p)}. ${p.minutes} minutes, ${p.questions.length} questions.`} />
        <ZoneTabs />
        <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
        <div className="mb-5 mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => void start()} disabled={starting} className={BUTTON_PRIMARY}>
            <Play size={14} aria-hidden /> {starting ? 'Starting...' : 'Start timed attempt'}
          </button>
          <button type="button" onClick={() => window.print()} className={BUTTON_QUIET}>
            <Printer size={14} aria-hidden /> Print
          </button>
          {!keys && (
            <button type="button" onClick={() => void showSolutions()} disabled={keysBusy} className={BUTTON_QUIET}>
              <Eye size={14} aria-hidden /> {keysBusy ? 'Loading...' : 'Show solutions'}
            </button>
          )}
          {p.sourceUrl && (
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className={BUTTON_QUIET}>
              <ExternalLink size={14} aria-hidden /> Original file
            </a>
          )}
        </div>
        <div role="status" aria-live="polite">
          {startError && <Notice text={startError.text} status={startError.status} className="mb-3" />}
          {keysNote && (
            <div className="mb-3">
              <Notice text={keysNote.text} status={keysNote.status} className="inline" />{' '}
              {keysNote.blocked && (
                <button type="button" onClick={() => void start()} className="font-bold underline underline-offset-2">
                  Resume the attempt
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <article className="rounded-[24px] border border-[var(--line)] bg-[var(--panel)] p-[18px] sm:p-7 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-black">
        <header className="mb-5 hidden border-b border-neutral-400 pb-3 print:block">
          <h1 className="break-words text-[20px] font-extrabold">{p.title}</h1>
          <p className="text-[12px]">{`${sourceLabel(p)}. Time allowed: ${p.minutes} minutes. Total marks: ${p.questions.reduce((n, q) => n + q.marks, 0)}.`}</p>
        </header>
        <div className="mb-4 flex flex-wrap gap-2 print:hidden">
          <Chip variant={p.source === 'NORTH_PRACTICE' ? 'solid' : 'quiet'}>{sourceLabel(p)}</Chip>
          <Chip>{`${p.questions.reduce((n, q) => n + q.marks, 0)} marks`}</Chip>
        </div>
        {keys && <p className="mb-4 text-[12.5px] font-bold text-[var(--ink-2)] print:text-black">Solutions are shown.</p>}
        <QuestionList questions={p.questions} showKeys={!!keys} />
      </article>
    </Page>
  );
}

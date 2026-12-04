'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { MessageCircleQuestion } from 'lucide-react';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { INPUT, useAction, type MyCollege } from '@/components/college/shared';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { PerchError, describe, useLoad } from '@/components/perch/api';
import { BTN_QUIET, BTN_SOLID, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import AnswerItem from './AnswerItem';
import type { DoubtDetail } from './types';

/** One doubt and its answers. Mount it with `key={id}` so nothing carries over from another doubt. */
export default function DoubtView({ id }: { id: string }) {
  const router = useRouter();
  const viewer = useSession().data?.user?.id;
  const doubt = useLoad<DoubtDetail>(`/api/doubts/${id}`);
  const me = useLoad<MyCollege>('/api/colleges/me');
  const act = useAction(doubt.reload);
  const del = useAction();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [reply, setReply] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  const d = doubt.data;
  const status = doubt.error instanceof PerchError ? doubt.error.status : 0;
  if (!d && (status === 403 || status === 404)) {
    return (
      <Page>
        <EmptyState
          icon={MessageCircleQuestion}
          hue="pink"
          title="This doubt is not available"
          body="It may have been deleted, or it belongs to a college you are not an active member of."
          action={{ label: 'Go to your college', href: '/huddle/college' }}
        />
      </Page>
    );
  }

  const role = me.data?.member?.status === 'ACTIVE' ? me.data.member.role : null;
  const asker = !!d && d.asker.id === viewer;
  const teacher = role === 'TEACHER' || role === 'COLLEGE_ADMIN';
  const canAnswer = !!d && teacher && !asker && !d.resolvedAt;
  const busy = act.busy || del.busy;

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act.run('post your answer', `/api/doubts/${id}/answers`, 'POST', { body: reply.trim() });
    if (ok) setReply('');
  };
  const remove = async () => {
    if (await del.run('delete this doubt', `/api/doubts/${id}`, 'DELETE')) router.push('/huddle/doubts');
  };

  return (
    <Page>
      <PageHeader zone="huddle" title="Doubt" lead={<Link href="/huddle/doubts" className="underline">Back to all doubts</Link>} />
      {doubt.loading && <Skeleton />}
      {doubt.error && !d && <LoadFailed text={describe(doubt.error, 'load this doubt')} onRetry={doubt.reload} />}
      {d && (
        <div className="flex min-w-0 flex-col gap-3.5">
          <Panel as="section" className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Chip variant={d.resolvedAt ? 'solid' : 'quiet'} hue="green">{d.resolvedAt ? 'Resolved' : 'Open'}</Chip>
              <span className="min-w-0 break-words text-[12px] text-[var(--ink-2)]">Asked by {d.asker.name ?? '(no name)'}</span>
            </div>
            <h2 ref={heading} tabIndex={-1} className="mt-2 break-words text-[20px] font-bold tracking-[-0.01em] outline-none">{d.title}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-[1.6]">{d.body}</p>
            {asker && d.answers.length === 0 && (
              <div className="mt-4">
                <button
                  type="button"
                  className={BTN_QUIET}
                  disabled={busy}
                  onClick={() =>
                    setConfirm({
                      title: 'Delete this doubt?',
                      body: 'It is removed for everyone. You can only delete a doubt nobody has answered.',
                      label: 'Delete doubt',
                      run: remove,
                    })
                  }
                >
                  Delete doubt
                </button>
              </div>
            )}
          </Panel>
          <Panel as="section" className="min-w-0">
            <h2 className="text-[15px] font-bold tracking-[-0.01em]">
              {d.answers.length} {d.answers.length === 1 ? 'answer' : 'answers'}
            </h2>
            {d.answers.length === 0 && (
              <p className="mt-2 text-[13px] text-[var(--ink-2)]">No answers yet. A teacher at your college will see it here.</p>
            )}
            <ul aria-label="Answers" className="mt-1 flex flex-col divide-y divide-[var(--line)]">
              {d.answers.map((a) => (
                <AnswerItem
                  key={a.id}
                  answer={a}
                  busy={busy}
                  mine={a.author.id === viewer && teacher && !a.helpfulAt}
                  canMark={asker && !d.resolvedAt}
                  onEdit={async (body) => !!(await act.run('save your answer', `/api/doubts/answers/${a.id}`, 'PATCH', { body }))}
                  onDelete={() =>
                    setConfirm({
                      title: 'Delete your answer?',
                      body: 'It is removed for everyone.',
                      label: 'Delete answer',
                      run: () => act.run('delete your answer', `/api/doubts/answers/${a.id}`, 'DELETE'),
                    })
                  }
                  onMark={() =>
                    setConfirm({
                      title: 'Mark this answer helpful?',
                      body: `This is final. It resolves your doubt, gives ${a.author.name ?? 'the teacher'} 5 mentor points, and you cannot undo it or pick another answer.`,
                      label: 'Mark helpful',
                      run: () => act.run('mark the answer helpful', `/api/doubts/answers/${a.id}/helpful`, 'POST'),
                    })
                  }
                />
              ))}
            </ul>
            {canAnswer && (
              <form onSubmit={(e) => void post(e)} className="mt-3 flex flex-col gap-3">
                <label className="text-[13px] font-semibold">
                  Your answer
                  <textarea className={`${INPUT} mt-1.5 min-h-28 font-normal`} value={reply} onChange={(e) => setReply(e.target.value)} required minLength={2} maxLength={4000} />
                </label>
                <div>
                  <button type="submit" className={BTN_SOLID} disabled={busy || reply.trim().length < 2}>
                    Post answer
                  </button>
                </div>
              </form>
            )}
            {me.error && !me.data && (
              <div className="mt-3">
                <LoadFailed text={describe(me.error, 'check your role')} onRetry={me.reload} />
              </div>
            )}
            {me.data && !canAnswer && !d.resolvedAt && !asker && (
              <p className="mt-3 text-[13px] text-[var(--ink-2)]">Only teachers and college admins of this college can answer.</p>
            )}
            <ErrorLine text={act.error ?? del.error} />
          </Panel>
        </div>
      )}
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Page>
  );
}

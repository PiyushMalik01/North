'use client';

import { useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import { ActionButton, TextAreaField, messageOf } from '@/components/app/ui/form';
import { useDecide } from '@/lib/quests/hooks';
import { CATEGORY_LABEL, type ReviewItemDTO } from '@/lib/quests/types';
import { cn } from '@/lib/utils';

const when = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** One submission: who, what, the proof, and the decision. */
export function ReviewCard({ item }: { item: ReviewItemDTO }) {
  const decide = useDecide();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const pending = item.status === 'PENDING';

  return (
    <article className="rounded-[22px] bg-[var(--panel)] p-5 ring-1 ring-[var(--line)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[var(--ink-2)]">
            <span className="rounded-full bg-[var(--panel-2)] px-2.5 py-0.5 font-bold text-[var(--ink)]">
              {item.questTitle ? `Quest: ${item.questTitle}` : CATEGORY_LABEL[item.category]}
            </span>
            <span>
              {item.student.name ?? item.student.email}
              {item.student.college ? ` · ${item.student.college}` : ''}
              {item.student.year ? ` · year ${item.student.year}` : ''}
            </span>
            <span>· {when.format(new Date(item.createdAt))}</span>
          </p>
          <h3 className="mt-2 text-[16px] font-bold text-[var(--ink)]">{item.title}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--c-yellow)] px-3 py-1 text-[12.5px] font-extrabold tabular-nums text-[var(--ink)]">
          {pending ? `+${item.xp} xp if approved` : `${item.xpAwarded} xp granted`}
        </span>
      </div>

      <p className="mt-2 max-w-[70ch] whitespace-pre-line text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
        {item.description}
      </p>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex max-w-full items-center gap-1.5 break-all rounded-full bg-[var(--panel-2)] px-3.5 py-2 text-[12.5px] font-bold text-[var(--ink)] hover:bg-[var(--surface-3)]"
      >
        Open the proof
        <ExternalLink size={13} strokeWidth={2.2} aria-hidden />
        <span className="font-semibold text-[var(--ink-2)]">{new URL(item.url).hostname}</span>
      </a>

      {!pending && (
        <p
          className={cn(
            'mt-4 rounded-[14px] px-3.5 py-2.5 text-[12.5px]',
            item.status === 'REJECTED'
              ? 'bg-[var(--danger-wash)] text-[var(--danger)]'
              : 'bg-[var(--panel-2)] text-[var(--ink-2)]'
          )}
        >
          {item.status === 'APPROVED' ? 'Approved' : 'Rejected'}
          {item.reviewerName ? ` by ${item.reviewerName}` : ''}
          {item.reviewNote ? `: ${item.reviewNote}` : ''}
        </p>
      )}

      {pending && item.isOwn && (
        <p className="mt-4 text-[12.5px] font-semibold text-[var(--ink-2)]">
          This is your own submission; another reviewer has to decide it.
        </p>
      )}

      {pending && !item.isOwn && (
        <div className="mt-4 border-t border-[var(--line)] pt-4">
          {rejecting ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                decide.mutate({ id: item.id, decision: 'reject', note });
              }}
              className="space-y-3"
            >
              <TextAreaField
                label="Why is this not approved?"
                hint="The student sees this, so say what would make it acceptable."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
                minLength={5}
                maxLength={500}
                autoFocus
              />
              <div className="flex flex-wrap gap-2.5">
                <ActionButton
                  type="submit"
                  tone="danger"
                  disabled={decide.isPending || note.trim().length < 5}
                >
                  <X size={15} strokeWidth={2.4} aria-hidden />
                  Reject with this reason
                </ActionButton>
                <ActionButton
                  tone="quiet"
                  onClick={() => setRejecting(false)}
                  disabled={decide.isPending}
                >
                  Cancel
                </ActionButton>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <ActionButton
                disabled={decide.isPending}
                onClick={() => decide.mutate({ id: item.id, decision: 'approve' })}
              >
                <Check size={15} strokeWidth={2.6} aria-hidden />
                Approve · +{item.xp} xp
              </ActionButton>
              <ActionButton
                tone="quiet"
                onClick={() => setRejecting(true)}
                disabled={decide.isPending}
              >
                Reject
              </ActionButton>
            </div>
          )}
          {decide.error && (
            <p role="alert" className="mt-2 text-[12.5px] font-semibold text-[var(--danger)]">
              {messageOf(decide.error)}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

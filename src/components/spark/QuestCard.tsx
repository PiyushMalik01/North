'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Clock, ExternalLink, Gift, UserCheck } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { messageOf } from '@/components/app/ui/form';
import { useClaimQuest } from '@/lib/quests/hooks';
import type { QuestDTO } from '@/lib/quests/types';
import { cn } from '@/lib/utils';
import { ProofDialog } from './ProofDialog';

/** What an AUTO quest counts, in words, and where to go to do it. */
const ACTION: Record<string, { noun: [string, string]; href: string; cta: string }> = {
  'material.completed': {
    noun: ['lesson', 'lessons'],
    href: '/trace/courses',
    cta: 'Pick a lesson',
  },
  'course.completed': {
    noun: ['course', 'courses'],
    href: '/trace/courses',
    cta: 'Open your courses',
  },
  'assessment.passed': {
    noun: ['coding challenge', 'coding challenges'],
    href: '/prove/code',
    cta: 'Try a challenge',
  },
};

const WINDOW: Record<QuestDTO['period'], string> = {
  DAILY: ' today',
  WEEKLY: ' this week',
  ONCE: '',
};

/**
 * One quest. Nothing on it can be ticked by hand: AUTO quests show progress the
 * server measured from what you actually did, and EVIDENCE quests take proof
 * that a teacher or admin approves.
 */
export function QuestCard({ quest }: { quest: QuestDTO }) {
  const claim = useClaimQuest();
  const [proofOpen, setProofOpen] = useState(false);
  const ready = quest.status === 'ready';
  const claimed = quest.status === 'claimed';
  const action = quest.progress?.action ? ACTION[quest.progress.action] : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col gap-4 rounded-[22px] bg-[var(--panel)] p-[18px] ring-1',
        ready ? 'ring-[var(--active)]' : 'ring-[var(--line)]'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-bold leading-snug text-[var(--ink)]">{quest.title}</h3>
          <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--ink-2)]">
            {quest.description}
          </p>
        </div>
        <Chip variant={claimed ? 'quiet' : 'solid'} hue={ready ? 'mint' : 'gold'}>
          +{quest.reward} xp
        </Chip>
      </div>

      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
        {quest.verification === 'AUTO' ? (
          <>
            <BadgeCheck size={14} strokeWidth={2.2} aria-hidden />
            Checked automatically from your activity
          </>
        ) : (
          <>
            <UserCheck size={14} strokeWidth={2.2} aria-hidden />
            Approved by a teacher from the proof you submit
          </>
        )}
      </p>

      {quest.progress && (
        <Meter
          value={(quest.progress.current / quest.progress.target) * 100}
          height={5}
          hue={quest.progress.current >= quest.progress.target ? 'mint' : 'gold'}
          caption={`${quest.progress.current} of ${quest.progress.target} ${
            action ? action.noun[quest.progress.target === 1 ? 0 : 1] : 'done'
          }${WINDOW[quest.period]}`}
        />
      )}

      {quest.verification === 'EVIDENCE' && <EvidenceStatus quest={quest} />}

      <div className="mt-auto flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-semibold text-[var(--ink-2)]">
          {claimed
            ? `Done · ${quest.reward} xp banked`
            : ready
              ? 'Verified. The XP is yours.'
              : quest.status === 'pending'
                ? 'Waiting for a reviewer'
                : quest.verification === 'EVIDENCE'
                  ? quest.evidenceHint
                  : 'Counts as soon as you do it'}
        </span>

        {ready && (
          <button
            type="button"
            disabled={claim.isPending}
            onClick={() => claim.mutate(quest.id)}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 disabled:opacity-60"
          >
            <Gift size={14} strokeWidth={2.3} aria-hidden />
            Claim {quest.reward} xp
          </button>
        )}
        {quest.status === 'in_progress' && action && (
          <Link
            href={action.href}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)]"
          >
            {action.cta}
            <ArrowRight size={14} strokeWidth={2.3} aria-hidden />
          </Link>
        )}
        {(quest.status === 'open' || quest.status === 'rejected') && (
          <button
            type="button"
            onClick={() => setProofOpen(true)}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
          >
            {quest.status === 'rejected' ? 'Submit again' : 'Submit proof'}
          </button>
        )}
      </div>

      {claim.error && (
        <p role="alert" className="text-[12px] font-semibold text-[var(--danger)]">
          {messageOf(claim.error)}
        </p>
      )}

      {proofOpen && (
        <ProofDialog
          open
          onOpenChange={setProofOpen}
          category="QUEST"
          questId={quest.id}
          heading={`Proof for "${quest.title}"`}
          hint={quest.evidenceHint ?? 'Link to the work and describe it.'}
          xp={quest.reward}
        />
      )}
    </motion.article>
  );
}

function EvidenceStatus({ quest }: { quest: QuestDTO }) {
  const s = quest.submission;
  if (!s || quest.status === 'open') return null;
  return (
    <div
      className={cn(
        'rounded-[14px] px-3.5 py-3 text-[12.5px] leading-[1.5]',
        s.status === 'REJECTED' ? 'bg-[var(--danger-wash)]' : 'bg-[var(--panel-2)]'
      )}
    >
      <p className="flex items-center gap-1.5 font-bold text-[var(--ink)]">
        {s.status === 'PENDING' && <Clock size={13} strokeWidth={2.3} aria-hidden />}
        {s.status === 'PENDING'
          ? 'Submitted, waiting for review'
          : s.status === 'REJECTED'
            ? 'Not approved'
            : 'Approved'}
      </p>
      <a
        href={s.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[var(--ink-2)] underline underline-offset-2 hover:text-[var(--ink)]"
      >
        {s.title}
        <ExternalLink size={12} strokeWidth={2.2} aria-hidden />
      </a>
      {s.status === 'REJECTED' && s.reviewNote && (
        <p className="mt-1.5 text-[var(--danger)]">Reviewer: {s.reviewNote}</p>
      )}
    </div>
  );
}

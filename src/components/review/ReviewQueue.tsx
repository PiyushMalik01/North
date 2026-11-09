'use client';

import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { Pills } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { messageOf } from '@/components/app/ui/form';
import { useReviewQueue } from '@/lib/quests/hooks';
import { ReviewCard } from './ReviewCard';

type Tab = 'PENDING' | 'APPROVED' | 'REJECTED';

/**
 * The proof review queue for teachers and admins. Oldest first, so nobody
 * waits longest; every decision is final and logged with who made it.
 */
export function ReviewQueue() {
  const [tab, setTab] = useState<Tab>('PENDING');
  const { data = [], isPending, error } = useReviewQueue(tab);

  return (
    <Page>
      <header className="mb-5">
        <h1 className="text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em] text-[var(--ink)] sm:text-[30px]">
          Proof reviews
        </h1>
        <p className="mt-2 max-w-[66ch] text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
          Students submit links to work done outside North: projects, merged pull requests, GSSoC,
          hackathon wins, and weekly build-in-public posts. Open the proof, check it is theirs, then
          approve or say why not. The XP for each kind is fixed; you only decide yes or no.
        </p>
      </header>

      <Pills
        options={[
          { value: 'PENDING', label: 'Waiting' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        layoutId="review-tab"
        ariaLabel="Review status"
        className="mb-5"
      />

      {isPending ? (
        <div
          aria-busy="true"
          className="h-[180px] animate-pulse rounded-[22px] bg-[var(--panel)] motion-reduce:animate-none"
        />
      ) : error ? (
        <p
          role="alert"
          className="rounded-[20px] bg-[var(--panel)] p-5 text-[13px] text-[var(--ink-2)]"
        >
          The queue could not load. {messageOf(error)}
        </p>
      ) : data.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          hue="mint"
          title={tab === 'PENDING' ? 'Nothing waiting' : 'Nothing here yet'}
          body={
            tab === 'PENDING'
              ? 'Every submission has been decided. New ones appear here as students send them.'
              : 'Decided submissions collect here with the reviewer and the reason.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {data.map((item) => (
            <li key={item.id}>
              <ReviewCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

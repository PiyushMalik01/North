'use client';

import { useState } from 'react';
import { Plus, Trophy } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { LoadFailed, Skeleton, BTN_QUIET, BTN_SOLID } from '@/components/perch/parts';
import { describe } from '@/components/perch/api';
import { ChallengeCard } from './ChallengeCard';
import { ChallengeForm } from './ChallengeForm';
import type { ChallengeItem, ChallengePage } from './challengeTypes';
import { useFlareRights } from './useFlareRights';
import { usePaged } from './usePaged';

const STATES: PillOption[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'judging', label: 'Judging' },
  { value: 'closed', label: 'Closed' },
];
const read = { items: (p: ChallengePage) => p.items, next: (p: ChallengePage) => p.nextCursor };
const slugOf = (c: ChallengeItem) => c.slug;

/** flare - challenges. The server filters open, judging and closed; "All" also lists the ones that open soon. */
export function ChallengesView() {
  const [state, setState] = useState('all');
  const [posting, setPosting] = useState(false);
  const rights = useFlareRights();
  const list = usePaged<ChallengePage, ChallengeItem>(`/api/challenges${state === 'all' ? '' : `?state=${state}`}`, read, slugOf);

  return (
    <Page>
      <PageHeader
        zone="flare"
        title="Challenges"
        lead="Real briefs from North and from colleges. Enter with a link to your work. If the poster accepts it, it becomes dated proof of work on your record."
        actions={
          rights.canHost && (
            <button type="button" className={posting ? BTN_QUIET : BTN_SOLID} aria-expanded={posting} onClick={() => setPosting((v) => !v)}>
              <Plus size={14} aria-hidden className="mr-1" /> Post a challenge
            </button>
          )
        }
      />
      {posting && rights.canHost && (
        <ChallengeForm admin={rights.admin} collegeSlug={rights.collegeSlug} onPosted={list.reload} onClose={() => setPosting(false)} />
      )}
      <Pills options={STATES} value={state} onChange={setState} layoutId="challenge-state" ariaLabel="Filter challenges by state" className="mb-5" />

      {list.error && !list.hasData ? (
        <LoadFailed text={describe(list.error, 'load challenges')} onRetry={list.reload} />
      ) : list.loading ? (
        <Skeleton rows={4} />
      ) : list.items.length === 0 ? (
        <EmptyState icon={Trophy} hue="gold" title="No challenges here" body="Nothing matches this state right now. Try All, or check back when one is posted." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {list.items.map((c) => (
              <ChallengeCard key={c.slug} c={c} />
            ))}
          </div>
          {list.moreError && <p role="alert" className="mt-3 text-[13px] text-[var(--ink)]">{list.moreError}</p>}
          {list.next && (
            <button type="button" disabled={list.busy} onClick={() => void list.loadMore()} className={`${BTN_QUIET} mt-4 self-center`}>
              {list.busy ? 'Loading...' : 'Load more'}
            </button>
          )}
        </>
      )}
    </Page>
  );
}

'use client';

import { useState } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { LoadFailed, Skeleton, BTN_QUIET, BTN_SOLID } from '@/components/perch/parts';
import { describe, useLoad } from '@/components/perch/api';
import { KIND_META } from './FlareAtoms';
import { EventForm } from './EventForm';
import { FeaturedEvent } from './FeaturedEvent';
import { FlareCard } from './FlareCard';
import { FlareRail } from './FlareRail';
import { EVENT_KINDS, type EventItem, type EventKind, type EventPage } from './types';
import { useFlareRights } from './useFlareRights';
import { usePaged } from './usePaged';

const SCOPES: PillOption[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
];
const KINDS: PillOption[] = [
  { value: 'all', label: 'All kinds' },
  ...EVENT_KINDS.map((k) => ({ value: k, label: KIND_META[k].label })),
];
const read = { items: (p: EventPage) => p.events, next: (p: EventPage) => p.nextCursor };
const slugOf = (e: EventItem) => e.slug;

/** flare - events, read from the server: what is on, what you are in, and what you may host. */
export function FlareView() {
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const [kind, setKind] = useState<EventKind | 'all'>('all');
  const [hosting, setHosting] = useState(false);
  const rights = useFlareRights();
  const upcoming = useLoad<EventPage>('/api/events?scope=upcoming');
  const list = usePaged<EventPage, EventItem>(`/api/events?scope=${scope}${kind === 'all' ? '' : `&kind=${kind}`}`, read, slugOf);
  const { reload: reloadRail } = upcoming;

  const changed = (slug: string, change: Partial<EventItem>) => {
    list.patch(slug, change);
    reloadRail();
  };
  const featured = scope === 'upcoming' && kind === 'all' ? list.items.find((e) => e.featured) : undefined;
  const rest = list.items.filter((e) => e !== featured);
  const mine = upcoming.data ? upcoming.data.events.filter((e) => e.registered) : null;

  return (
    <Page rail={<FlareRail mine={mine} />}>
      <PageHeader
        zone="flare"
        title="Events you can still join"
        lead="Hackathons, contests, workshops and meetups run by North, by colleges and by communities. Register to hold your place."
        actions={
          rights.canHost && (
            <button type="button" className={hosting ? BTN_QUIET : BTN_SOLID} aria-expanded={hosting} onClick={() => setHosting((v) => !v)}>
              <Plus size={14} aria-hidden className="mr-1" /> Host an event
            </button>
          )
        }
      />
      {hosting && rights.canHost && (
        <EventForm admin={rights.admin} collegeName={rights.collegeName} onCreated={() => { list.reload(); reloadRail(); }} onClose={() => setHosting(false)} />
      )}

      {featured && <FeaturedEvent ev={featured} onChange={changed} />}

      <div className="mb-5 flex min-w-0 flex-col gap-3">
        <Pills options={SCOPES} value={scope} onChange={(v) => setScope(v as 'upcoming' | 'past')} layoutId="flare-scope" ariaLabel="Upcoming or past events" />
        <Pills options={KINDS} value={kind} onChange={(v) => setKind(v as EventKind | 'all')} layoutId="flare-filter" size="sm" ariaLabel="Filter events by kind" />
      </div>

      {list.error && !list.hasData ? (
        <LoadFailed text={describe(list.error, 'load events')} onRetry={list.reload} />
      ) : list.loading ? (
        <Skeleton rows={4} />
      ) : rest.length === 0 && !featured ? (
        <EmptyState
          icon={CalendarClock}
          hue="salmon"
          title={scope === 'past' ? 'No past events here' : 'Nothing of this kind is scheduled'}
          body={scope === 'past' ? 'Events that have ended show up here.' : 'Events come and go through the term. Switch to All kinds to see what is open right now.'}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {rest.map((ev) => (
              <FlareCard key={ev.slug} ev={ev} past={scope === 'past'} onChange={changed} />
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

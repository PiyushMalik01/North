'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bookmark, WifiOff } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import type { DriftItem, DriftKind } from '@/lib/drift/feed';
import { DriftRail } from './DriftRail';
import { KINDS, KIND_META } from './kinds';
import { SignalCard } from './SignalCard';

/**
 * drift - the feed, read from North's own data on every visit (see
 * src/lib/drift/feed.ts). Each signal carries a labelled kind, its source and
 * its age, and links to the thing itself; saving one puts it on the shelf.
 */

type FilterValue = 'all' | DriftKind | 'saved';
type Load = { s: 'loading' } | { s: 'error' } | { s: 'ready'; items: DriftItem[] };

export default function DriftView() {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [load, setLoad] = useState<Load>({ s: 'loading' });
  const saved = useProgressStore((s) => s.savedDriftIds);
  const toggleSavedDrift = useProgressStore((s) => s.toggleSavedDrift);

  useEffect(() => {
    let live = true;
    fetch('/api/drift', { cache: 'no-store' })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{ items: DriftItem[] }>)
          : Promise.reject(new Error(String(r.status)))
      )
      .then((d) => live && setLoad({ s: 'ready', items: d.items }))
      .catch(() => live && setLoad({ s: 'error' }));
    return () => {
      live = false;
    };
  }, []);

  const feed = load.s === 'ready' ? load.items : [];
  const filtered = feed.filter((sig) => {
    if (filter === 'all') return true;
    if (filter === 'saved') return saved.includes(sig.id);
    return sig.kind === filter;
  });

  const options: PillOption[] = [
    { value: 'all', label: 'Everything', count: feed.length },
    ...KINDS.map((k) => ({
      value: k,
      label: KIND_META[k].label,
      icon: KIND_META[k].icon,
      count: feed.filter((d) => d.kind === k).length,
    })),
    {
      value: 'saved',
      label: 'Saved',
      icon: Bookmark,
      count: feed.filter((d) => saved.includes(d.id)).length,
    },
  ];

  return (
    <Page rail={<DriftRail savedCount={saved.length} />}>
      <PageHeader
        zone="drift"
        title="What is moving around you"
        lead="Events and challenges you can join, what other students proved this week, hiring demand and news from your college. Save anything worth coming back to and it lands on your shelf."
      />

      <Pills
        options={options}
        value={filter}
        onChange={(v) => setFilter(v as FilterValue)}
        layoutId="drift-filter"
        ariaLabel="Filter the feed"
        className="mb-5"
      />

      {load.s === 'loading' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[22px] bg-[var(--panel)]" />
          ))}
        </div>
      )}
      {load.s === 'error' && (
        <EmptyState
          icon={WifiOff}
          hue="salmon"
          title="The feed did not load"
          body="North could not reach the server. Check your connection and reload the page."
        />
      )}
      {load.s === 'ready' && (
        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-3 lg:grid-cols-2"
          >
            {filtered.length === 0 ? (
              <div className="lg:col-span-2">
                <EmptyState
                  icon={Bookmark}
                  hue="peach"
                  title={filter === 'saved' ? 'Your shelf is empty' : 'Nothing in this filter'}
                  body={
                    filter === 'saved'
                      ? 'Tap the bookmark on any signal and it will be waiting here later.'
                      : 'Nothing of this kind right now. New events, challenges and courses show up here as they land.'
                  }
                />
              </div>
            ) : (
              filtered.map((sig) => (
                <SignalCard
                  key={sig.id}
                  signal={sig}
                  isSaved={saved.includes(sig.id)}
                  onToggle={toggleSavedDrift}
                />
              ))
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </Page>
  );
}

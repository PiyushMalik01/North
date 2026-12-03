'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Newspaper,
  TrendingUp,
  Users,
  Waves,
} from 'lucide-react';
import { driftFeed, driftKinds, type DriftItem, type DriftKind } from '@/data/platform/drift';
import { useProgressStore } from '@/store/progressStore';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';

/**
 * drift - the feed.
 *
 * A feed is only useful if you can tell at a glance what kind of thing each
 * item is and why it is in front of you. Each signal now carries a labelled
 * kind chip in its own colour, its source, and its age; saving one puts it on
 * the shelf, which the rail explains rather than leaving you to discover.
 */

type FilterValue = 'all' | DriftKind | 'saved';

const KIND_META: Record<
  DriftKind,
  { icon: typeof Newspaper; hue: PastelKey; label: string; why: string }
> = {
  news: {
    icon: Newspaper,
    hue: 'blue',
    label: 'News',
    why: 'A release or change in a tool you are learning',
  },
  market: {
    icon: TrendingUp,
    hue: 'mint',
    label: 'Market',
    why: 'Hiring and demand data for your field',
  },
  peer: { icon: Users, hue: 'pink', label: 'Peers', why: 'What students around you are shipping' },
  event: {
    icon: CalendarDays,
    hue: 'peach',
    label: 'Events',
    why: 'Something with a date you could join',
  },
};

export default function DriftView() {
  const [filter, setFilter] = useState<FilterValue>('all');
  const saved = useProgressStore((s) => s.savedDriftIds);
  const toggleSavedDrift = useProgressStore((s) => s.toggleSavedDrift);

  const filtered = driftFeed.filter((sig) => {
    if (filter === 'all') return true;
    if (filter === 'saved') return saved.includes(sig.id);
    return sig.kind === filter;
  });

  const options: PillOption[] = [
    { value: 'all', label: 'Everything', count: driftFeed.length },
    ...driftKinds.map((k) => ({
      value: k.id,
      label: KIND_META[k.id].label,
      icon: KIND_META[k.id].icon,
      count: driftFeed.filter((d) => d.kind === k.id).length,
    })),
    { value: 'saved', label: 'Saved', icon: Bookmark, count: saved.length },
  ];

  return (
    <Page rail={<DriftRail savedCount={saved.length} />}>
      <PageHeader
        zone="drift"
        title="What is moving in your field"
        lead="Releases, hiring data, and what other students are building. Save anything worth coming back to and it lands on your shelf."
      />

      <Pills
        options={options}
        value={filter}
        onChange={(v) => setFilter(v as FilterValue)}
        layoutId="drift-filter"
        ariaLabel="Filter the feed"
        className="mb-5"
      />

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
                    : 'No signals of this kind right now. The feed refreshes as new things land.'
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
    </Page>
  );
}

function SignalCard({
  signal,
  isSaved,
  onToggle,
}: {
  signal: DriftItem;
  isSaved: boolean;
  onToggle: (id: string) => void;
}) {
  const meta = KIND_META[signal.kind];
  const Icon = meta.icon;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="flex flex-col rounded-[22px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]"
          style={{ background: PASTEL[meta.hue].fill, color: INK }}
          title={meta.why}
        >
          <Icon size={16} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[var(--ink-3)]">
            <span style={{ color: 'var(--ink-2)' }}>{meta.label}</span>
            <span>·</span>
            <span>{signal.source}</span>
            <span>·</span>
            <span>{signal.ago}</span>
          </p>
          <h3 className="mt-1 text-[15px] font-bold leading-snug text-[var(--ink)]">
            {signal.title}
          </h3>
        </div>
        <button
          type="button"
          aria-label={isSaved ? 'Remove from your shelf' : 'Save to your shelf'}
          title={isSaved ? 'Remove from your shelf' : 'Save to your shelf'}
          onClick={() => onToggle(signal.id)}
          className={cn(
            'shrink-0 rounded-full p-2 transition-colors',
            isSaved ? '' : 'hover:bg-[var(--panel-2)]',
          )}
          style={{
            background: isSaved ? 'var(--active)' : 'transparent',
            color: isSaved ? 'var(--active-fg)' : 'var(--ink-3)',
          }}
        >
          {isSaved ? <BookmarkCheck size={15} strokeWidth={2.2} /> : <Bookmark size={15} strokeWidth={2.2} />}
        </button>
      </div>

      <p className="mt-2.5 text-[13px] leading-[1.55] text-[var(--ink-2)]">{signal.body}</p>

      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {signal.tags.map((tag) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>
    </motion.article>
  );
}

function DriftRail({ savedCount }: { savedCount: number }) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.peach.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Your shelf
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {savedCount}
          <span className="ml-1.5 text-[14px] font-bold">saved</span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          The shelf is yours alone. Nothing expires off it, so it is a safe place to park an article
          you have no time for right now.
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">What each kind means</p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {driftKinds.map((k) => {
            const meta = KIND_META[k.id];
            const Icon = meta.icon;
            return (
              <li key={k.id} className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px]"
                  style={{ background: PASTEL[meta.hue].fill, color: INK }}
                >
                  <Icon size={12} strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-bold text-[var(--ink)]">
                    {meta.label}
                  </span>
                  <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
                    {meta.why}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className="flex items-center gap-2.5 rounded-[24px] p-[18px]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <Waves size={16} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
        <p className="text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          This feed is curated for the skills on your path. Finish more of it and what drifts in
          changes with you.
        </p>
      </div>
    </>
  );
}

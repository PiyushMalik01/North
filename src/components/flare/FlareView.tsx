'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CalendarClock, Flame } from 'lucide-react';
import { flareEvents, flareKinds, type FlareKind } from '@/data/platform/flare';
import { useProgressStore } from '@/store/progressStore';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { KIND_META, KindPill, SpotsBar } from './FlareAtoms';
import { FlareCard } from './FlareCard';

/**
 * flare - live events.
 *
 * Registering used to live in component state, so the moment you navigated away
 * the app forgot you had signed up. It is now part of your progress, and the
 * rail lists what you are actually booked into.
 */
export function FlareView() {
  const [activeKind, setActiveKind] = useState<FlareKind | 'all'>('all');
  const registered = useProgressStore((s) => s.registeredEventIds);
  const toggle = useProgressStore((s) => s.toggleEventRegistration);

  const featured = flareEvents.find((e) => e.featured);
  const rest = flareEvents.filter((e) => !e.featured);
  const visible = activeKind === 'all' ? rest : rest.filter((e) => e.kind === activeKind);

  const options: PillOption[] = [
    { value: 'all', label: 'All events', count: rest.length },
    ...flareKinds.map((k) => ({
      value: k.id,
      label: KIND_META[k.id].label,
      count: rest.filter((e) => e.kind === k.id).length,
    })),
  ];

  return (
    <Page rail={<FlareRail registeredIds={registered} />}>
      <PageHeader
        zone="flare"
        title="Events you can still join"
        lead="Hackathons, contests, workshops and meetups run by North and by colleges. Registering here keeps the date on your profile."
      />

      {featured && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.21, 0.6, 0.35, 1] }}
          className="on-pastel relative mb-6 overflow-hidden rounded-[24px] p-5"
          style={{ background: PASTEL.purple.fill, color: INK }}
        >
          <svg
            className="pointer-events-none absolute -right-8 -top-10 rotate-12"
            width="170"
            height="170"
            viewBox="0 0 100 100"
            fill={PASTEL.purple.deco}
            aria-hidden
          >
            <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
          </svg>

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold"
                  style={{ color: INK }}
                >
                  Featured
                </span>
                <KindPill kind={featured.kind} />
                <span className="text-[11.5px] font-bold" style={{ color: inkAlpha(0.6) }}>
                  {featured.date} · run by {featured.host}
                </span>
              </div>

              <h2 className="mt-3 text-[24px] font-extrabold leading-[1.15] tracking-[-0.01em]">
                {featured.title}
              </h2>
              <p className="mt-2 max-w-[62ch] text-[13px] leading-[1.55]" style={{ color: inkAlpha(0.68) }}>
                {featured.blurb}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {featured.tags.map((tag) => (
                  <Chip key={tag} on="ink">
                    {tag}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="w-full shrink-0 lg:w-[240px]">
              <SpotsBar spots={featured.spots} spotsLeft={featured.spotsLeft} />
              <button
                type="button"
                onClick={() => toggle(featured.id)}
                className="mt-3 w-full rounded-full py-3 text-[13px] font-bold transition-transform hover:scale-[1.02]"
                style={
                  registered.includes(featured.id)
                    ? { background: 'rgba(255,255,255,0.8)', color: INK }
                    : { background: INK, color: '#fff' }
                }
              >
                {registered.includes(featured.id) ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <Check size={14} strokeWidth={2.6} /> You are in
                  </span>
                ) : (
                  'Register'
                )}
              </button>
            </div>
          </div>
        </motion.section>
      )}

      <Pills
        options={options}
        value={activeKind}
        onChange={(v) => setActiveKind(v as FlareKind | 'all')}
        layoutId="flare-filter"
        ariaLabel="Filter events by kind"
        className="mb-5"
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          hue="salmon"
          title="Nothing of this kind is scheduled"
          body="Events come and go through the term. Switch to All events to see what is open right now."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {visible.map((ev) => (
            <FlareCard
              key={ev.id}
              ev={ev}
              isReg={registered.includes(ev.id)}
              onToggle={toggle}
            />
          ))}
        </div>
      )}
    </Page>
  );
}

function FlareRail({ registeredIds }: { registeredIds: string[] }) {
  const mine = flareEvents.filter((e) => registeredIds.includes(e.id));

  return (
    <>
      <div className="on-pastel rounded-[24px] p-[18px]" style={{ background: PASTEL.salmon.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          You are registered for
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {mine.length}
          <span className="ml-1.5 text-[14px] font-bold">event{mine.length === 1 ? '' : 's'}</span>
        </p>
        {mine.length === 0 ? (
          <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
            Nothing yet. Registering is free and you can cancel from the same button.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {mine.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[12.5px] font-bold">{e.title}</span>
                <span className="shrink-0 text-[11.5px]" style={{ color: inkAlpha(0.6) }}>
                  {e.date}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Section title="What the kinds mean" className="mt-0">
        <ul className="flex flex-col gap-2.5 rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
          {flareKinds.map((k) => {
            const meta = KIND_META[k.id];
            const Icon = meta.icon;
            return (
              <li key={k.id} className="flex items-center gap-2.5">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]"
                  style={{ background: PASTEL[meta.hue].fill, color: INK }}
                >
                  <Icon size={13} />
                </span>
                <span className="text-[12.5px] text-[var(--ink-2)]">
                  <span className="font-bold text-[var(--ink)]">{meta.label}</span> -{' '}
                  {k.id === 'hackathon'
                    ? 'build something over a weekend, in a team'
                    : k.id === 'contest'
                      ? 'timed problems, ranked at the end'
                      : k.id === 'workshop'
                        ? 'someone teaches, you follow along'
                        : 'informal, in person or on a call'}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      <div
        className="flex items-center gap-2.5 rounded-[24px] p-[18px]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <Flame size={16} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
        <p className="text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Events are the fastest way to get something real on your profile. One weekend beats a
          month of tutorials.
        </p>
      </div>
    </>
  );
}

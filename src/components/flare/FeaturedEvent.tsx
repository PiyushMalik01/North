'use client';

import { motion } from 'framer-motion';
import { Chip } from '@/components/app/ui/Chip';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { KindPill, SpotsBar } from './FlareAtoms';
import { RegisterButton } from './RegisterButton';
import { audienceLabel, formatWhen, type EventItem } from './types';

/** The one event North pins to the top. Same facts as a card, on the purple block. */
export function FeaturedEvent({ ev, onChange }: { ev: EventItem; onChange: (slug: string, change: Partial<EventItem>) => void }) {
  const audience = audienceLabel(ev);
  const facts = [ev.location, ev.url, ev.prize && `Prize: ${ev.prize}`, audience].filter(Boolean);
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.21, 0.6, 0.35, 1] }}
      className="on-pastel relative mb-6 overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.purple.fill, color: INK }}
    >
      <svg className="pointer-events-none absolute -right-8 -top-10 rotate-12" width="170" height="170" viewBox="0 0 100 100" fill={PASTEL.purple.deco} aria-hidden>
        <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
      </svg>

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold" style={{ color: INK }}>
              Featured
            </span>
            <KindPill kind={ev.kind} />
            <span className="min-w-0 break-words text-[11.5px] font-bold" style={{ color: inkAlpha(0.6) }}>
              {formatWhen(ev.startsAt, ev.endsAt)} · run by {ev.host}
            </span>
          </div>

          <h2 className="mt-3 break-words text-[24px] font-extrabold leading-[1.15] tracking-[-0.01em]">{ev.title}</h2>
          <p className="mt-2 max-w-[62ch] break-words text-[13px] leading-[1.55]" style={{ color: inkAlpha(0.68) }}>
            {ev.blurb}
          </p>
          {facts.length > 0 && (
            <ul className="mt-2 flex max-w-[62ch] flex-col gap-0.5 text-[12px] font-semibold leading-[1.5]" style={{ color: inkAlpha(0.68) }}>
              {facts.map((f) => (
                <li key={f} className="min-w-0 break-words [overflow-wrap:anywhere]">{f}</li>
              ))}
            </ul>
          )}
          {ev.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ev.tags.map((tag) => (
                <Chip key={tag} on="ink">
                  {tag}
                </Chip>
              ))}
            </div>
          )}
        </div>

        <div className="w-full shrink-0 lg:w-[240px]">
          <SpotsBar capacity={ev.capacity} spotsLeft={ev.spotsLeft} taken={ev.registrationCount} />
          <div className="mt-3">
            <RegisterButton ev={ev} tone="hero" onChange={(c) => onChange(ev.slug, c)} />
          </div>
        </div>
      </div>
    </motion.section>
  );
}

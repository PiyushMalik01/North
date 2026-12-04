'use client';

import { CalendarDays, Gift, Link2, MapPin, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { Chip } from '@/components/app/ui/Chip';
import { KindPill, SpotsBar } from './FlareAtoms';
import { RegisterButton } from './RegisterButton';
import { audienceLabel, formatWhen, type EventItem } from './types';

interface FlareCardProps {
  ev: EventItem;
  /** Past events have nothing to register for. */
  past: boolean;
  onChange: (slug: string, change: Partial<EventItem>) => void;
}

const FACT = 'flex items-start gap-1.5 text-[12px] leading-[1.45] text-[var(--ink-2)] [&>svg]:mt-0.5 [&>svg]:shrink-0';

/** One event: kind, when, who runs it, where, what is on offer, and whether you can get in. */
export function FlareCard({ ev, past, onChange }: FlareCardProps) {
  const audience = audienceLabel(ev);
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex h-full min-w-0 flex-col gap-3 rounded-[22px] border bg-[var(--panel)] p-[18px] ${ev.registered ? 'border-[var(--active)]' : 'border-[var(--line)]'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <KindPill kind={ev.kind} />
        {audience && (
          <Chip icon={Users} title={audience}>
            {ev.audience === 'COLLEGE' ? ev.college?.name : ev.community?.name}
          </Chip>
        )}
      </div>

      <div className="min-w-0">
        <h3 className="break-words text-[16px] font-bold leading-tight text-[var(--ink)]">{ev.title}</h3>
        <p className="mt-0.5 break-words text-[11.5px] font-semibold text-[var(--ink-3)]">Run by {ev.host}</p>
      </div>

      <p className="break-words text-[12.5px] leading-[1.55] text-[var(--ink-2)]">{ev.blurb}</p>

      <ul className="flex flex-col gap-1.5">
        <li className={FACT}>
          <CalendarDays size={13} aria-hidden /> <span>{formatWhen(ev.startsAt, ev.endsAt)}</span>
        </li>
        {ev.location && (
          <li className={FACT}>
            <MapPin size={13} aria-hidden /> <span className="min-w-0 break-words">{ev.location}</span>
          </li>
        )}
        {ev.url && (
          <li className={FACT}>
            <Link2 size={13} aria-hidden />
            <a href={ev.url} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all font-semibold text-[var(--ink)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ink)]">
              {ev.url}
            </a>
          </li>
        )}
        {ev.prize && (
          <li className={FACT}>
            <Gift size={13} aria-hidden /> <span className="min-w-0 break-words">{ev.prize}</span>
          </li>
        )}
      </ul>

      {ev.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ev.tags.map((tag) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-1">
        <SpotsBar capacity={ev.capacity} spotsLeft={ev.spotsLeft} taken={ev.registrationCount} />
        {past ? (
          <p className="text-[12px] font-semibold text-[var(--ink-3)]">{ev.registered ? 'You were registered' : 'This event has ended'}</p>
        ) : (
          <RegisterButton ev={ev} onChange={(c) => onChange(ev.slug, c)} />
        )}
      </div>
    </motion.article>
  );
}

'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Bell,
  CalendarClock,
  Flame,
  Megaphone,
  Users,
  Zap,
} from 'lucide-react';
import { INK, PASTEL, type PastelKey } from '@/components/app/ui/palette';
import type { PingKind } from '@/data/platform/ping';
import type { InboxItem } from '@/lib/platform/notifications';
import { cn } from '@/lib/utils';

const KIND_META: Record<PingKind, { icon: typeof Bell; hue: PastelKey }> = {
  system: { icon: Bell, hue: 'blue' },
  social: { icon: Users, hue: 'pink' },
  streak: { icon: Flame, hue: 'gold' },
  achievement: { icon: Award, hue: 'mint' },
  event: { icon: Zap, hue: 'purple' },
  reminder: { icon: CalendarClock, hue: 'peach' },
};

const ROW =
  'flex w-full items-start gap-3 rounded-[20px] p-4 text-left transition-[filter] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

/** One inbox message. Opening it marks it read; a message with a link goes there. */
export function PingRow({ ping, onOpen }: { ping: InboxItem; onOpen: () => void }) {
  const reduce = useReducedMotion();
  const meta = KIND_META[ping.kind];
  const Icon = ping.announcement ? Megaphone : meta.icon;
  const className = cn(ROW, !ping.read && 'hover:brightness-[0.98]');
  const style = {
    background: 'var(--panel)',
    border: `1px solid ${ping.read ? 'var(--line)' : 'var(--line-2)'}`,
  };

  const content = (
    <>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
        style={{ background: PASTEL[meta.hue].fill, color: INK }}
        aria-hidden
      >
        <Icon size={17} strokeWidth={1.9} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className="text-[13.5px] font-bold text-[var(--ink)]"
            style={{ opacity: ping.read ? 0.75 : 1 }}
          >
            {ping.title}
          </span>
          {(ping.personal || ping.announcement) && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
              style={{ background: 'var(--panel-2)', color: 'var(--ink-2)' }}
            >
              {ping.personal ? 'you' : 'everyone'}
            </span>
          )}
          {!ping.read && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: PASTEL.pink.deco }}
            >
              <span className="sr-only">Unread</span>
            </span>
          )}
        </span>
        {ping.body && (
          <span className="mt-1 block whitespace-pre-line text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            {ping.body}
          </span>
        )}
        <span className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-3)]">
          {ping.ago}
          {ping.link && (
            <>
              <span aria-hidden>·</span> Open{' '}
              <ArrowUpRight size={11} strokeWidth={2.4} aria-hidden />
            </>
          )}
        </span>
      </span>
    </>
  );

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      {ping.link ? (
        <Link href={ping.link} onClick={onOpen} className={className} style={style}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={className} style={style}>
          {content}
        </button>
      )}
    </motion.li>
  );
}

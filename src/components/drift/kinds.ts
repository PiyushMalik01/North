import { CalendarDays, Newspaper, TrendingUp, Users } from 'lucide-react';
import type { PastelKey } from '@/components/app/ui/palette';
import type { DriftKind } from '@/lib/drift/feed';

/** What each kind of signal is, and why it is in the feed. */
export const KIND_META: Record<
  DriftKind,
  { icon: typeof Newspaper; hue: PastelKey; label: string; why: string }
> = {
  news: {
    icon: Newspaper,
    hue: 'blue',
    label: 'News',
    why: 'New free courses, and announcements from your college',
  },
  market: {
    icon: TrendingUp,
    hue: 'mint',
    label: 'Market',
    why: 'Hiring demand, and how placements went at your college',
  },
  peer: {
    icon: Users,
    hue: 'pink',
    label: 'Peers',
    why: 'How many students proved a skill this week',
  },
  event: {
    icon: CalendarDays,
    hue: 'peach',
    label: 'Events',
    why: 'Events and challenges you can join',
  },
};

export const KINDS: DriftKind[] = ['event', 'peer', 'market', 'news'];

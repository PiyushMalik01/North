/**
 * The sidebar nav model for the app shell.
 *
 * Routes and sub-routes stay sourced from `nest/zones.ts` (single source of
 * truth). What this file adds is *presentation and comprehension*: an icon, a
 * pastel hue, and — most importantly — a plain-English name and a one-line
 * explanation for every zone.
 *
 * North's zone names (nest, trace, prove, drift…) are deliberately invented, so
 * nothing in the UI may ever show one on its own. Every place a zone is named,
 * the plain name travels with it: the rail on hover, the page header, the
 * search results, the sub-nav. That is what makes the product learnable on day
 * one without giving up the brand.
 */
import {
  Home,
  Route,
  ShieldCheck,
  Zap,
  Code2,
  Waves,
  Users,
  Flame,
  Trophy,
  Briefcase,
  CalendarRange,
  Bell,
  CircleUser,
  type LucideIcon,
} from 'lucide-react';
import { ZONES, type NavZone } from '@/components/nest/zones';
import { PASTEL, type PastelKey } from './ui/palette';

export type { PastelKey };
export { PASTEL };

export interface ZoneMeta {
  icon: LucideIcon;
  hue: PastelKey;
  /** What a first-time user would call this place. */
  plain: string;
  /** One sentence: what you do here, and why you would come. */
  blurb: string;
}

export const ZONE_META: Record<string, ZoneMeta> = {
  nest: {
    icon: Home,
    hue: 'gold',
    plain: 'Home',
    blurb: 'Where you land each day: your progress, your streak, and the next thing to do.',
  },
  trace: {
    icon: Route,
    hue: 'blue',
    plain: 'Skill path',
    blurb: 'Roadmaps and courses in the order that actually gets you job-ready.',
  },
  prove: {
    icon: ShieldCheck,
    hue: 'salmon',
    plain: 'Assessments',
    blurb: 'Short tests that prove a skill and unlock the next step on your path.',
  },
  spark: {
    icon: Zap,
    hue: 'mint',
    plain: 'Quests',
    blurb: 'Small daily and weekly goals worth XP, so showing up is never wasted.',
  },
  dive: {
    icon: Code2,
    hue: 'purple',
    plain: 'Code editor',
    blurb: 'Write and run real code in the browser, without leaving North.',
  },
  drift: {
    icon: Waves,
    hue: 'peach',
    plain: 'Feed',
    blurb: "What is moving in your field: news, hiring signals, and what your peers ship.",
  },
  huddle: {
    icon: Users,
    hue: 'pink',
    plain: 'Community',
    blurb: 'Rooms, direct chat, and the people you learn alongside.',
  },
  flare: {
    icon: Flame,
    hue: 'salmon',
    plain: 'Events',
    blurb: 'Hackathons, contests and college challenges you can still enter.',
  },
  perch: {
    icon: Trophy,
    hue: 'gold',
    plain: 'Leaderboard',
    blurb: 'Where you stand against your college and your year. Opt in, leave any time.',
  },
  field: {
    icon: Briefcase,
    hue: 'blue',
    plain: 'Careers',
    blurb: 'Open roles, the stacks companies hire for, and which skills are rising.',
  },
  chart: {
    icon: CalendarRange,
    hue: 'green',
    plain: 'Semester',
    blurb: 'Your subjects, grades, timetable, deadlines and past papers in one plan.',
  },
  ping: {
    icon: Bell,
    hue: 'pink',
    plain: 'Inbox',
    blurb: 'Announcements, reminders and your weekly digest.',
  },
  halo: {
    icon: CircleUser,
    hue: 'purple',
    plain: 'Profile',
    blurb: 'Your record: streak, stats, badges, and the skill passport you can share.',
  },
};

export interface NavItem extends NavZone, ZoneMeta {}

export interface NavSection {
  title: string;
  /** What the group is for, shown when the rail is open. */
  caption: string;
  items: NavItem[];
}

const byId = (id: string): NavItem => {
  const zone = ZONES.find((z) => z.id === id);
  if (!zone) throw new Error(`nav: unknown zone ${id}`);
  const meta = ZONE_META[id];
  if (!meta) throw new Error(`nav: no meta for zone ${id}`);
  return { ...zone, ...meta };
};

/** The grouped sidebar. Order and grouping is the product's information design. */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Learn',
    caption: 'Build the skill and prove it',
    items: ['nest', 'trace', 'prove', 'spark', 'dive'].map(byId),
  },
  {
    title: 'Explore',
    caption: 'Look outward',
    items: ['drift', 'flare', 'perch', 'chart'].map(byId),
  },
  {
    title: 'Connect',
    caption: 'People and work',
    items: ['huddle', 'field', 'ping'].map(byId),
  },
  {
    title: 'You',
    caption: 'Your record',
    items: ['halo'].map(byId),
  },
];

/** Flat list of every nav item (for lookups / active detection). */
export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

/** The nav item whose zone owns the current path. */
export function activeNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((z) => pathname === z.href || pathname.startsWith(z.href + '/'));
}

export function metaFor(id: string): ZoneMeta | undefined {
  return ZONE_META[id];
}

export function hueFor(id: string): PastelKey {
  return ZONE_META[id]?.hue ?? 'gold';
}

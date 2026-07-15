/**
 * Sidebar nav model for the unified app shell. Routes + subs stay sourced from
 * nest/zones.ts (single source of truth); here we add each zone's icon, its
 * pop-color hue, and the section it lives under.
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

/** The seven pop hues, keyed by name. Values mirror the CSS tokens in globals.css. */
export type PopHue = 'blue' | 'gold' | 'green' | 'purple' | 'orange' | 'pink' | 'cyan';

export const POP: Record<PopHue, { color: string; soft: string; varName: string }> = {
  blue: { color: 'var(--pop-blue)', soft: 'var(--pop-blue-soft)', varName: '--pop-blue' },
  gold: { color: 'var(--pop-gold)', soft: 'var(--pop-gold-soft)', varName: '--pop-gold' },
  green: { color: 'var(--pop-green)', soft: 'var(--pop-green-soft)', varName: '--pop-green' },
  purple: { color: 'var(--pop-purple)', soft: 'var(--pop-purple-soft)', varName: '--pop-purple' },
  orange: { color: 'var(--pop-orange)', soft: 'var(--pop-orange-soft)', varName: '--pop-orange' },
  pink: { color: 'var(--pop-pink)', soft: 'var(--pop-pink-soft)', varName: '--pop-pink' },
  cyan: { color: 'var(--pop-cyan)', soft: 'var(--pop-cyan-soft)', varName: '--pop-cyan' },
};

/** Per-zone presentation: icon + hue. */
export const ZONE_META: Record<string, { icon: LucideIcon; hue: PopHue }> = {
  nest: { icon: Home, hue: 'gold' },
  trace: { icon: Route, hue: 'blue' },
  prove: { icon: ShieldCheck, hue: 'orange' },
  spark: { icon: Zap, hue: 'green' },
  dive: { icon: Code2, hue: 'cyan' },
  drift: { icon: Waves, hue: 'purple' },
  huddle: { icon: Users, hue: 'pink' },
  flare: { icon: Flame, hue: 'orange' },
  perch: { icon: Trophy, hue: 'gold' },
  field: { icon: Briefcase, hue: 'cyan' },
  chart: { icon: CalendarRange, hue: 'blue' },
  ping: { icon: Bell, hue: 'pink' },
  halo: { icon: CircleUser, hue: 'purple' },
};

export interface NavItem extends NavZone {
  icon: LucideIcon;
  hue: PopHue;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const byId = (id: string): NavItem => {
  const zone = ZONES.find((z) => z.id === id);
  if (!zone) throw new Error(`nav: unknown zone ${id}`);
  const meta = ZONE_META[id];
  return { ...zone, icon: meta.icon, hue: meta.hue };
};

/** The grouped sidebar. Order + grouping is the product's information design. */
export const NAV_SECTIONS: NavSection[] = [
  { title: 'explore', items: ['nest', 'drift', 'flare', 'perch'].map(byId) },
  { title: 'train', items: ['trace', 'prove', 'spark', 'dive', 'chart'].map(byId) },
  { title: 'connect', items: ['huddle', 'field', 'ping'].map(byId) },
  { title: 'you', items: ['halo'].map(byId) },
];

/** Flat list of every nav item (for lookups / active detection). */
export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

/** The nav item whose zone owns the current path. */
export function activeNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find(
    (z) => pathname === z.href || pathname.startsWith(z.href + '/'),
  );
}

export function hueFor(id: string): PopHue {
  return ZONE_META[id]?.hue ?? 'gold';
}

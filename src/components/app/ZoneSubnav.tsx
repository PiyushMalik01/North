'use client';

import { usePathname } from 'next/navigation';
import { activeZone } from '@/components/nest/zones';
import { Pills, type PillOption } from './ui/Pills';

/**
 * The tab row for zones that hold more than one place (trace, huddle, field,
 * chart). Rendered by the page itself, directly under its heading.
 *
 * Every tab here leads somewhere real. The version this replaced advertised
 * places like "map" and "notes" that were empty placeholders, while the actual
 * content of the zone hid behind a second, differently-styled toggle further
 * down the page.
 */
export function ZoneTabs({ className }: { className?: string }) {
  const pathname = usePathname();
  const zone = activeZone(pathname);
  if (!zone?.subs?.length) return null;

  const options: PillOption[] = zone.subs.map((sub) => ({
    value: sub.href,
    label: sub.label,
    href: sub.href,
  }));

  // Longest matching href wins, so `/trace/courses` does not light up `/trace`.
  const active =
    [...zone.subs]
      .map((s) => s.href)
      .filter((href) => pathname === href || pathname.startsWith(href + '/'))
      .sort((a, b) => b.length - a.length)[0] ?? zone.subs[0].href;

  return (
    <Pills
      options={options}
      value={active}
      layoutId="zone-tabs"
      ariaLabel={`${zone.label} sections`}
      className={className ?? 'mb-5'}
    />
  );
}

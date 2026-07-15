'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { activeZone } from '@/components/nest/zones';
import { springIndicator } from './motion';

/**
 * Secondary tab row for zones with sub-places (trace, prove, huddle, …). The
 * active pill springs between tabs (black lens, like the reference scope pills).
 * Renders nothing for flat zones.
 */
export function ZoneSubnav() {
  const pathname = usePathname();
  const zone = activeZone(pathname);
  if (!zone?.subs || zone.subs.length === 0) return null;

  return (
    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-1 pb-3">
      {zone.subs.map((sub) => {
        const active = pathname === sub.href;
        return (
          <Link
            key={sub.href}
            href={sub.href}
            aria-current={active ? 'page' : undefined}
            className="relative shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold capitalize transition-colors"
            style={{ color: active ? 'var(--active-fg)' : 'var(--ink-2)' }}
          >
            {active && (
              <motion.span
                layoutId="subnav-pill"
                className="absolute inset-0 -z-0 rounded-full"
                style={{ background: 'var(--active)' }}
                transition={springIndicator}
              />
            )}
            <span className="relative z-[1]">{sub.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

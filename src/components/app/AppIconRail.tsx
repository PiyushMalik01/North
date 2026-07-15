'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { Settings, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_SECTIONS, POP, type NavItem } from './nav';
import { springIndicator } from './motion';

/**
 * The slim icon rail, cloned from the education dashboard: a rounded cream panel
 * with the penguin mark up top, one icon per zone, and a black active lens that
 * springs between them (Motion layoutId). Sections are separated by hairlines;
 * settings + avatar sit at the foot. Labels show on hover (title) and in the
 * topbar, so the rail stays compact.
 */
export function AppIconRail() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const name = session?.user?.name ?? session?.user?.email?.split('@')[0] ?? 'guest';
  const initial = (name[0] ?? '?').toUpperCase();

  return (
    <aside
      className="flex w-[64px] shrink-0 flex-col items-center rounded-[26px] py-4"
      style={{ background: 'var(--rail)', border: '1px solid var(--line)' }}
    >
      {/* brand mark */}
      <Link
        href="/dashboard"
        aria-label="North - home"
        className="flex h-9 w-9 items-center justify-center rounded-full"
        style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
      >
        <span className="font-[family-name:var(--font-oswald)] text-[15px] font-bold">N</span>
      </Link>

      {/* nav */}
      <nav className="no-scrollbar mt-5 flex flex-1 flex-col items-center gap-1 overflow-y-auto">
        {NAV_SECTIONS.map((section, si) => (
          <Fragment key={section.title}>
            {si > 0 && <span className="my-1.5 h-px w-6" style={{ background: 'var(--line)' }} />}
            {section.items.map((item) => (
              <RailIcon
                key={item.id}
                item={item}
                active={pathname === item.href || pathname.startsWith(item.href + '/')}
              />
            ))}
          </Fragment>
        ))}
      </nav>

      {/* foot */}
      <div className="mt-3 flex flex-col items-center gap-2">
        <Link
          href="/settings"
          title="Settings"
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-2)] transition-colors hover:bg-[var(--panel-2)] hover:text-[var(--ink)]"
        >
          <Settings size={18} strokeWidth={1.8} />
        </Link>
        <Link
          href="/halo"
          title={name}
          aria-label="Your profile"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold"
          style={{ background: 'var(--c-purple)', color: 'var(--ink)' }}
        >
          {initial}
        </Link>
      </div>
    </aside>
  );
}

function RailIcon({ item, active }: { item: NavItem; active: boolean }) {
  const Icon: LucideIcon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors"
    >
      {active && (
        <motion.span
          layoutId="rail-lens"
          className="absolute inset-0 rounded-full"
          style={{ background: 'var(--active)' }}
          transition={springIndicator}
        />
      )}
      <Icon
        size={19}
        strokeWidth={1.9}
        className="relative z-[1] transition-colors"
        style={{ color: active ? 'var(--active-fg)' : 'var(--ink-2)' }}
      />
    </Link>
  );
}

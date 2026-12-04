'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { LogIn, Settings } from 'lucide-react';
import { NAV_SECTIONS, PASTEL, type NavItem } from './nav';
import { springIndicator } from './motion';
import { INK } from './ui/palette';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';

const COLLAPSED = 64;
const OPEN = 244;

/**
 * The left rail.
 *
 * Collapsed it is the reference's slim icon strip. On hover or keyboard focus
 * it opens over the canvas into a labelled menu: section headings, the plain
 * English name of every zone, and North's own word for it underneath. Thirteen
 * unlabelled icons named `perch` and `halo` are unusable on day one; this keeps
 * the compact silhouette while making the whole map readable at a glance.
 */
export function AppIconRail() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  const name = session?.user?.name ?? session?.user?.email?.split('@')[0] ?? 'Guest';
  const initial = (name[0] ?? '?').toUpperCase();
  const avatar = useMyAvatar(!!session?.user);

  return (
    <div
      className="relative z-30 shrink-0 print:hidden"
      style={{ width: COLLAPSED }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <motion.aside
        className="absolute inset-y-0 left-0 flex flex-col overflow-hidden rounded-[26px] py-4"
        style={{
          background: 'var(--rail)',
          border: '1px solid var(--line)',
          boxShadow: open ? '0 24px 60px -28px rgba(27,25,23,0.35)' : 'none',
        }}
        animate={{ width: open ? OPEN : COLLAPSED }}
        initial={false}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 38 }}
      >
        {/* brand */}
        <Link
          href="/dashboard"
          aria-label="North home"
          className="mx-[15px] flex h-9 shrink-0 items-center gap-2.5 rounded-full"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-oswald)] text-[15px] font-bold"
            style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          >
            N
          </span>
          <span
            className="whitespace-nowrap font-[family-name:var(--font-oswald)] text-[17px] font-bold tracking-wide text-[var(--ink)] transition-opacity duration-150"
            style={{ opacity: open ? 1 : 0 }}
          >
            NORTH
          </span>
        </Link>

        {/* zones */}
        <nav
          className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-[11px]"
          aria-label="Zones"
        >
          {NAV_SECTIONS.map((section, si) => (
            <Fragment key={section.title}>
              <div className="flex h-6 items-center px-[4px]">
                {open ? (
                  <span className="whitespace-nowrap text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                    {section.title}
                  </span>
                ) : (
                  si > 0 && <span className="mx-auto h-px w-6" style={{ background: 'var(--line)' }} />
                )}
              </div>
              {section.items.map((zone) => (
                <RailItem
                  key={zone.id}
                  zone={zone}
                  open={open}
                  active={pathname === zone.href || pathname.startsWith(zone.href + '/')}
                />
              ))}
            </Fragment>
          ))}
        </nav>

        {/* foot */}
        <div className="mt-2 flex shrink-0 flex-col gap-0.5 px-[11px] pt-2">
          <span className="mx-[4px] mb-1 h-px" style={{ background: 'var(--line)' }} />
          <FootLink href="/settings" open={open} label="Settings">
            <Settings size={18} strokeWidth={1.8} />
          </FootLink>
          {session?.user ? (
            <FootLink href="/halo" open={open} label={name} sub="Your profile">
              {avatar ? (
                <BuiltAvatar value={avatar} size={26} />
              ) : (
                <span
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-full text-[12px] font-bold"
                  style={{ background: PASTEL.purple.fill, color: INK }}
                >
                  {initial}
                </span>
              )}
            </FootLink>
          ) : (
            <FootLink href="/login" open={open} label="Sign in" sub="Keep your progress">
              <LogIn size={18} strokeWidth={1.8} />
            </FootLink>
          )}
        </div>
      </motion.aside>
    </div>
  );
}

function RailItem({ zone, open, active }: { zone: NavItem; open: boolean; active: boolean }) {
  const Icon = zone.icon;
  return (
    <Link
      href={zone.href}
      aria-label={`${zone.plain} (${zone.label})`}
      aria-current={active ? 'page' : undefined}
      title={open ? undefined : `${zone.plain} - ${zone.label}`}
      className="relative flex h-10 shrink-0 items-center gap-2.5 rounded-full pl-[7px] pr-2"
    >
      {active && (
        <motion.span
          layoutId="rail-lens"
          className="absolute inset-0 rounded-full"
          style={{ background: 'var(--active)' }}
          transition={springIndicator}
        />
      )}
      <span
        className="relative z-[1] flex h-[26px] w-[26px] shrink-0 items-center justify-center"
        style={{ color: active ? 'var(--active-fg)' : 'var(--ink-2)' }}
      >
        <Icon size={19} strokeWidth={1.9} />
      </span>
      <span
        className="relative z-[1] min-w-0 flex-1 transition-opacity duration-150"
        style={{ opacity: open ? 1 : 0 }}
        aria-hidden={!open}
      >
        <span
          className="block truncate text-[13px] font-bold leading-tight"
          style={{ color: active ? 'var(--active-fg)' : 'var(--ink)' }}
        >
          {zone.plain}
        </span>
        <span
          className="block truncate text-[10.5px] font-semibold lowercase leading-tight"
          style={{ color: active ? 'rgba(255,255,255,0.62)' : 'var(--ink-3)' }}
        >
          {zone.label}
        </span>
      </span>
    </Link>
  );
}

function FootLink({
  href,
  open,
  label,
  sub,
  children,
}: {
  href: string;
  open: boolean;
  label: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={sub ? `${label} - ${sub}` : label}
      title={open ? undefined : label}
      className="flex h-10 shrink-0 items-center gap-2.5 rounded-full pl-[7px] pr-2 transition-colors hover:bg-[var(--panel-2)]"
    >
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center text-[var(--ink-2)]">
        {children}
      </span>
      <span
        className="min-w-0 flex-1 truncate text-[13px] font-bold text-[var(--ink)] transition-opacity duration-150"
        style={{ opacity: open ? 1 : 0 }}
        aria-hidden={!open}
      >
        {label}
      </span>
    </Link>
  );
}

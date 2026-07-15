'use client';

import { useState, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Bell, Settings, UserRound, CornerDownLeft } from 'lucide-react';
import { NAV_ITEMS, POP } from './nav';

const SCOPES: { label: string; href: string }[] = [
  { label: 'Skills', href: '/trace' },
  { label: 'Courses', href: '/trace/roadmap' },
  { label: 'People', href: '/huddle' },
  { label: 'Jobs', href: '/field' },
];

/**
 * The search header, cloned from the intelly top row: a pink circular search
 * button, a rounded quick-jump input that filters zones and routes on select,
 * "In:" scope shortcuts, and dark circular account controls on the right.
 */
export function AppTopbar() {
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return NAV_ITEMS.filter(
      (z) => z.label.toLowerCase().includes(q) || z.hint.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [query]);

  const go = (href: string) => {
    setQuery('');
    setFocused(false);
    inputRef.current?.blur();
    router.push(href);
  };

  const open = focused && matches.length > 0;

  return (
    <div className="flex items-center gap-3 px-1 pb-3.5">
      {/* pink search button */}
      <button
        onClick={() => inputRef.current?.focus()}
        aria-label="Search"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105"
        style={{ background: 'var(--c-pink)', color: 'var(--ink)' }}
      >
        <Search size={17} strokeWidth={2.2} />
      </button>

      {/* search + scope pills */}
      <div className="relative min-w-0 flex-1">
        <div
          className="flex h-12 items-center rounded-full pl-5 pr-2"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 120)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) go(matches[0].href);
              if (e.key === 'Escape') inputRef.current?.blur();
            }}
            placeholder="Search North"
            aria-label="Search"
            className="min-w-[60px] flex-1 bg-transparent text-[13.5px] font-medium text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
          />
          <span className="mr-2.5 hidden text-[12px] text-[var(--ink-2)] md:block">In:</span>
          <div className="hidden items-center gap-1 md:flex">
            {SCOPES.map((s) => (
              <button
                key={s.label}
                onClick={() => router.push(s.href)}
                className="rounded-full border border-dashed px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
                style={{ borderColor: 'var(--line-2)' }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {open && (
          <div
            className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-3xl p-1.5"
            style={{ background: 'var(--panel)', boxShadow: '0 20px 50px -18px rgba(27,25,23,0.35)', border: '1px solid var(--line)' }}
          >
            {matches.map((z) => {
              const Icon = z.icon;
              return (
                <button
                  key={z.id}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(z.href)}
                  className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--panel-2)]"
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: POP[z.hue].soft, color: POP[z.hue].color }}
                  >
                    <Icon size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold capitalize text-[var(--ink)]">{z.label}</span>
                    <span className="block truncate text-[11px] text-[var(--ink-3)]">{z.hint}</span>
                  </span>
                </button>
              );
            })}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] text-[var(--ink-3)]">
              <CornerDownLeft size={11} /> enter to jump
            </div>
          </div>
        )}
      </div>

      {/* right controls */}
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <RoundBtn label="Account" onClick={() => router.push('/halo')}>
          <UserRound size={16} strokeWidth={2} />
        </RoundBtn>
        <RoundBtn label="Notifications" onClick={() => router.push('/ping')}>
          <Bell size={16} strokeWidth={2} />
        </RoundBtn>
        <RoundBtn label="Settings" onClick={() => router.push('/settings')}>
          <Settings size={16} strokeWidth={2} />
        </RoundBtn>
      </div>
    </div>
  );
}

function RoundBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105"
      style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
    >
      {children}
    </button>
  );
}

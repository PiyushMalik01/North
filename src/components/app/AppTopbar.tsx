'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, CornerDownLeft, Flame, Zap } from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { useLoadStatus } from '@/lib/dashboard/metrics';
import { useSkillStore, primaryTree } from '@/store/skillStore';
import { buildIndex, search, SCOPES, type SearchScope } from '@/lib/app/search';
import { INK, PASTEL } from './ui/palette';

/**
 * The app header: one search field and a live status.
 *
 * Search used to match zone names only, so typing "hooks" or "vercel" found
 * nothing, and the "In:" chips navigated away rather than narrowing anything.
 * It now searches the real library - courses, skills, assessments, quests,
 * roles - with the scope chips acting as filters, and every result says what it
 * is and where it lives. The right-hand side dropped three buttons that only
 * duplicated the rail, and shows your streak and XP instead.
 */
export function AppTopbar() {
  const router = useRouter();
  const courses = useContentStore((s) => s.courses);
  const roadmaps = useContentStore((s) => s.roadmaps);
  const streak = useProgressStore((s) => s.streakDays);
  const status = useLoadStatus();
  const xp = useProgressStore((s) => s.xp);

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [focused, setFocused] = useState(false);
  const [rawCursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const tree = useSkillStore((s) => primaryTree(s.trees));
  const index = useMemo(
    () => buildIndex(courses, roadmaps, tree?.nodes),
    [courses, roadmaps, tree]
  );
  const matches = useMemo(() => search(index, query, scope), [index, query, scope]);
  // Clamp rather than resetting from an effect: the result list can shrink under
  // the cursor as you type, and a stale index must never point past the end.
  const cursor = Math.min(rawCursor, Math.max(0, matches.length - 1));

  // Cmd/Ctrl-K focuses search from anywhere, the way every other tool works.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string) => {
    setQuery('');
    setFocused(false);
    inputRef.current?.blur();
    router.push(href);
  };

  const open = focused && query.trim().length > 0;

  return (
    <div className="flex items-center gap-3 px-1 pb-3.5">
      <button
        type="button"
        onClick={() => inputRef.current?.focus()}
        aria-label="Open search"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105"
        style={{ background: PASTEL.pink.fill, color: INK }}
      >
        <Search size={17} strokeWidth={2.2} />
      </button>

      <div className="relative min-w-0 flex-1">
        <div
          className="flex h-12 items-center rounded-full pl-5 pr-2"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 120)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, matches.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === 'Enter' && matches[cursor]) {
                go(matches[cursor].href);
              } else if (e.key === 'Escape') {
                inputRef.current?.blur();
              }
            }}
            placeholder="Search courses, skills, assessments, jobs"
            aria-label="Search North"
            className="min-w-[60px] flex-1 bg-transparent text-[13.5px] font-medium text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
          />
          <span className="mr-2 hidden text-[11.5px] font-semibold text-[var(--ink-3)] lg:block">
            In
          </span>
          <div className="hidden items-center gap-1 lg:flex">
            {SCOPES.map((s) => {
              const active = scope === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setScope(s.value);
                    setCursor(0);
                    inputRef.current?.focus();
                  }}
                  aria-pressed={active}
                  className="rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors"
                  style={
                    active
                      ? { background: 'var(--active)', color: 'var(--active-fg)' }
                      : { color: 'var(--ink-2)', border: '1px solid var(--line-2)' }
                  }
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <kbd
            className="ml-2 hidden shrink-0 rounded-md px-1.5 py-1 text-[10px] font-bold text-[var(--ink-3)] sm:block"
            style={{ background: 'var(--panel-2)' }}
          >
            Ctrl K
          </kbd>
        </div>

        {open && (
          <div
            role="listbox"
            aria-label="Search results"
            className="absolute left-0 right-0 top-14 z-40 overflow-hidden rounded-3xl p-1.5"
            style={{
              background: 'var(--panel)',
              boxShadow: '0 20px 50px -18px rgba(27,25,23,0.35)',
              border: '1px solid var(--line)',
            }}
          >
            {matches.length === 0 ? (
              <p className="px-3.5 py-4 text-[12.5px] text-[var(--ink-2)]">
                Nothing matches “{query.trim()}”
                {scope !== 'all' && ' in this filter'}. Try a broader word, or search everything.
              </p>
            ) : (
              matches.map((hit, i) => (
                <button
                  key={hit.id}
                  role="option"
                  aria-selected={i === cursor}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => go(hit.href)}
                  className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors"
                  style={{ background: i === cursor ? 'var(--panel-2)' : 'transparent' }}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold"
                    style={{ background: PASTEL[hit.hue].fill, color: INK }}
                  >
                    {hit.title[0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-[var(--ink)]">
                      {hit.title}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--ink-3)]">
                      {hit.context}
                    </span>
                  </span>
                </button>
              ))
            )}
            {matches.length > 0 && (
              <p className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] text-[var(--ink-3)]">
                <CornerDownLeft size={11} /> enter to open · ↑↓ to move
              </p>
            )}
          </div>
        )}
      </div>

      {/* live status - the two numbers worth carrying on every screen */}
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <StatusPill
          href="/halo"
          label={
            status === 'ready'
              ? `${streak} day streak`
              : status === 'failed'
                ? 'Streak not available'
                : 'Streak loading'
          }
          short={status === 'ready' ? `${streak}` : '-'}
          fill={PASTEL.gold.fill}
          icon={<Flame size={14} strokeWidth={2.2} />}
        />
        <StatusPill
          href="/spark"
          label={`${xp.toLocaleString()} xp`}
          short={xp.toLocaleString()}
          fill={PASTEL.mint.fill}
          icon={<Zap size={14} strokeWidth={2.2} />}
        />
      </div>
    </div>
  );
}

function StatusPill({
  href,
  label,
  short,
  fill,
  icon,
}: {
  href: string;
  label: string;
  short: string;
  fill: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold transition-transform hover:scale-105"
      style={{ background: fill, color: INK }}
    >
      {icon}
      <span className="tabular-nums">{short}</span>
    </Link>
  );
}

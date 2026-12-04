'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Panel } from '@/components/app/ui/Panel';
import type { RecruitPayload } from '@/lib/careers/recruit';

const field =
  'min-h-[42px] rounded-full border border-[var(--line)] bg-[var(--panel)] px-4 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--ink)]';

/** Search learners who opted in to recruiter visibility, by proven skill, name or college. */
export function RecruitSearch() {
  const [skill, setSkill] = useState('');
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  const { data, isPending, isError } = useQuery<RecruitPayload>({
    queryKey: ['recruit', skill, q, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page) });
      if (skill) params.set('skill', skill);
      if (q) params.set('q', q);
      const res = await fetch(`/api/recruit?${params}`);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
          Find learners
        </h1>
        <p className="mt-1 max-w-[62ch] text-[13.5px] text-[var(--ink-2)]">
          Only learners who chose to be shown to recruiters appear here. Every skill listed was
          passed in a timed North test.
        </p>
      </div>

      <form
        className="flex flex-wrap gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(text.trim());
          setPage(0);
        }}
      >
        <label className="sr-only" htmlFor="recruit-skill">
          Proven skill
        </label>
        <select
          id="recruit-skill"
          className={`${field} min-w-[200px] flex-1`}
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Any proven skill</option>
          {data?.skills.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="recruit-q">
          Name or college
        </label>
        <input
          id="recruit-q"
          className={`${field} min-w-[200px] flex-[2]`}
          placeholder="Name or college"
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)]"
        >
          <Search size={14} aria-hidden /> Search
        </button>
      </form>

      {isError ? (
        <p className="text-[13px] text-[var(--ink-2)]">
          The search did not load. Try again in a moment.
        </p>
      ) : isPending ? (
        <div className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)]" aria-busy="true" />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={Users}
          hue="blue"
          title="No one matches yet"
          body="Try another skill, or clear the name and college box."
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.results.map((r) => (
            <li key={r.username}>
              <Panel tone="white" radius={24} className="flex h-full flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/u/${r.username}`}
                      className="text-[16px] font-bold text-[var(--ink)] hover:underline"
                    >
                      {r.name}
                    </Link>
                    <p className="text-[12px] text-[var(--ink-3)]">
                      {[r.college, r.year ? `Year ${r.year}` : null].filter(Boolean).join(' · ') ||
                        `@${r.username}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] font-bold text-[var(--ink-2)]">
                    Level {r.level} · {r.streak}d streak
                  </span>
                </div>
                {r.skills.length === 0 && (
                  <p className="text-[12px] text-[var(--ink-3)]">No skill tests passed yet.</p>
                )}
                <ul className="flex flex-wrap gap-1.5">
                  {r.skills.slice(0, 6).map((s) => (
                    <li
                      key={s.slug}
                      className="rounded-full bg-[var(--panel-2)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink)]"
                    >
                      {s.name} <span className="tabular-nums text-[var(--ink-2)]">{s.score}%</span>
                    </li>
                  ))}
                  {r.skills.length > 6 && (
                    <li className="px-1 py-1 text-[11.5px] text-[var(--ink-3)]">
                      +{r.skills.length - 6} more
                    </li>
                  )}
                </ul>
              </Panel>
            </li>
          ))}
        </ul>
      )}

      {data && (page > 0 || data.hasMore) && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className={`${field} disabled:opacity-40`}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={!data.hasMore}
            onClick={() => setPage((p) => p + 1)}
            className={`${field} disabled:opacity-40`}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

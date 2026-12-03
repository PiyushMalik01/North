'use client';

import { useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LearnerNewsletter } from '@/lib/newsletter/types';
import { useFollow } from '@/lib/newsletter/useNewsletter';

/** Every skill, with a follow switch for its newsletter. Followed ones first. */
export function FollowList({ skills }: { skills: LearnerNewsletter['skills'] }) {
  const follow = useFollow();
  const [q, setQ] = useState('');
  const shown = skills
    .filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(b.subscribed) - Number(a.subscribed));
  const count = skills.filter((s) => s.subscribed).length;

  return (
    <div
      className="rounded-[24px] bg-[var(--panel)] p-[18px]"
      style={{ border: '1px solid var(--line)' }}
    >
      <p className="text-[14px] font-bold text-[var(--ink)]">Skills you follow</p>
      <p className="mt-0.5 text-[11.5px] text-[var(--ink-2)]">
        {count === 0
          ? 'Follow a skill to get its newsletter here and by email.'
          : `${count} followed. New issues land here and in your email.`}
      </p>
      <label className="relative mt-3 block">
        <span className="sr-only">Find a skill</span>
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-3)]"
          aria-hidden
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find a skill"
          className="min-h-[38px] w-full rounded-full border border-[var(--line)] bg-[var(--panel-2)] pl-8 pr-3 text-[12.5px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)] focus:border-[var(--ink)]"
        />
      </label>
      <ul className="mt-3 flex max-h-[420px] flex-col gap-1 overflow-y-auto pr-1">
        {shown.map((s) => (
          <li key={s.nodeId} className="flex items-center justify-between gap-3 py-1">
            <span className="min-w-0 truncate text-[12.5px] font-semibold text-[var(--ink)]">
              {s.name}
            </span>
            <button
              type="button"
              aria-pressed={s.subscribed}
              aria-label={`${s.subscribed ? 'Unfollow' : 'Follow'} ${s.name}`}
              onClick={() => follow.mutate({ nodeId: s.nodeId, subscribed: !s.subscribed })}
              className={cn(
                'inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full px-3 text-[11.5px] font-bold transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]',
                s.subscribed
                  ? 'bg-[var(--active)] text-[var(--active-fg)]'
                  : 'bg-[var(--panel-2)] text-[var(--ink-2)] hover:text-[var(--ink)]'
              )}
            >
              {s.subscribed ? (
                <Check size={12} strokeWidth={2.8} aria-hidden />
              ) : (
                <Plus size={12} strokeWidth={2.8} aria-hidden />
              )}
              {s.subscribed ? 'Following' : 'Follow'}
            </button>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="py-2 text-[12px] text-[var(--ink-3)]">No skill matches.</li>
        )}
      </ul>
    </div>
  );
}

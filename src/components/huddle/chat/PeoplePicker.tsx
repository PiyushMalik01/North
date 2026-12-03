'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { usePeopleSearch } from '@/lib/huddle/hooks';
import type { PersonDTO } from '@/lib/huddle/types';
import { Chip } from '@/components/app/ui/Chip';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Search by name and tick people. The parent owns the picked list. */
export function PeoplePicker({
  picked,
  onToggle,
  max,
  hide = [],
  id = 'chat-people',
}: {
  picked: PersonDTO[];
  onToggle: (p: PersonDTO) => void;
  max: number;
  /** People who should not be offered, such as the current members of a hub. */
  hide?: string[];
  id?: string;
}) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const search = usePeopleSearch(debounced);
  const results = (search.data ?? []).filter((p) => !hide.includes(p.id));

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const isPicked = (pid: string) => picked.some((p) => p.id === pid);

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={id}>Find people</Label>
        <Input
          id={id}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name"
          autoComplete="off"
          autoFocus
        />
      </div>

      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Picked people">
          {picked.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onToggle(p)}
                aria-label={`Remove ${p.name}`}
                className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <Chip variant="ink" icon={X}>
                  {p.name}
                </Chip>
              </button>
            </li>
          ))}
        </ul>
      )}

      <ul className="max-h-48 divide-y divide-[var(--line)] overflow-y-auto rounded-lg border border-[var(--line)]">
        {results.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-[var(--panel-2)]">
              <input
                type="checkbox"
                checked={isPicked(p.id)}
                disabled={!isPicked(p.id) && picked.length >= max}
                onChange={() => onToggle(p)}
                className="h-4 w-4 accent-[var(--ink)]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">{p.name}</span>
                {p.college && (
                  <span className="block truncate text-[11.5px] text-[var(--ink-2)]">{p.college}</span>
                )}
              </span>
            </label>
          </li>
        ))}
        {search.isSuccess && results.length === 0 && (
          <li className="px-3 py-3 text-[12.5px] text-[var(--ink-2)]">No one found.</li>
        )}
        {debounced.length < 3 && (
          <li className="px-3 py-3 text-[12.5px] text-[var(--ink-2)]">Type at least three letters.</li>
        )}
      </ul>
    </>
  );
}

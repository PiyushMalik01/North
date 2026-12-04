'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, GraduationCap, Lock, Plus } from 'lucide-react';
import { useCommunities, useMembership } from '@/lib/huddle/hooks';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { cn } from '@/lib/utils';
import { NewCommunity } from './NewCommunity';

const rowClass =
  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)]';

const activeStyle = { background: 'color-mix(in srgb, var(--text-primary) 8%, transparent)' };

/**
 * The room rail.
 *
 * `joined` was displayed nowhere and could not be changed - the communities
 * endpoint had no POST, so membership was whatever the seed inserted. Posting
 * now requires membership, so joining has to be reachable from here.
 */
export function CommunityRail({
  active,
  onSelect,
}: {
  active: string | undefined;
  onSelect: (slug?: string) => void;
}) {
  const [term, setTerm] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(term.trim()), 250);
    return () => clearTimeout(t);
  }, [term]);
  const { data, isLoading } = useCommunities(q);
  const membership = useMembership();

  function toggle(slug: string, joined: boolean, name: string) {
    membership.mutate(
      { communitySlug: slug, join: !joined },
      {
        onSuccess: () => toast.success(joined ? `Left ${name}` : `Joined ${name}`),
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not update'),
      }
    );
  }

  return (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
        rooms
      </p>

      <NewCommunity onCreated={onSelect} />
      <input
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        maxLength={50}
        aria-label="Search communities"
        placeholder="search communities"
        className="w-full rounded-lg border bg-transparent px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] border-[var(--scene-card-border)] focus-visible:border-[var(--text-secondary)]"
      />

      <button
        type="button"
        onClick={() => onSelect(undefined)}
        className={rowClass}
        style={!active ? activeStyle : undefined}
      >
        <span className="font-medium text-[var(--text-primary)]">all</span>
      </button>

      {isLoading &&
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="mx-3 h-8 animate-pulse rounded-lg bg-[color-mix(in_srgb,var(--text-muted)_10%,transparent)]" />
        ))}

      {data?.length === 0 && (
        <EmptyState
          size="inline"
          title={q ? 'No communities match' : 'No communities yet'}
          body={q ? 'Try another word, or start it yourself.' : 'Start the first one.'}
        />
      )}

      {data?.map((c) => (
        <div key={c.id} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelect(c.slug)}
            className={cn(rowClass, 'min-w-0 flex-1')}
            style={active === c.slug ? activeStyle : undefined}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[var(--text-primary)]">{c.name}</span>
              {(c.owned || c.college || c.visibility !== 'OPEN') && (
                <span className="mt-1 flex flex-wrap gap-1">
                  {c.owned && <Chip variant="ink">Yours</Chip>}
                  {c.visibility === 'PRIVATE' && (
                    <Chip>
                      <Lock size={10} aria-hidden /> Private
                    </Chip>
                  )}
                  {c.visibility === 'COLLEGE' && (
                    <Chip>
                      <GraduationCap size={10} aria-hidden /> College
                    </Chip>
                  )}
                  {c.college && <Chip className="max-w-full truncate" title={c.college}>{c.college}</Chip>}
                </span>
              )}
            </span>
            <span className="ml-auto shrink-0 text-[10px] tabular-nums text-[var(--text-muted)]">
              {c.memberCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggle(c.slug, c.joined, c.name)}
            disabled={membership.isPending}
            aria-label={c.joined ? `Leave ${c.name}` : `Join ${c.name}`}
            title={c.joined ? 'Joined - click to leave' : 'Join to post here'}
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors',
              'hover:bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]',
              'disabled:opacity-40'
            )}
            style={{ color: c.joined ? 'var(--text-primary)' : 'var(--text-muted)' }}
          >
            {c.joined ? <Check size={14} strokeWidth={2.5} /> : <Plus size={14} strokeWidth={2.5} />}
          </button>
        </div>
      ))}
    </div>
  );
}

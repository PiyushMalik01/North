'use client';

import { toast } from 'sonner';
import { Check, Plus } from 'lucide-react';
import { useCommunities, useMembership } from '@/lib/huddle/hooks';
import { cn } from '@/lib/utils';

const rowClass =
  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)]';

const activeStyle = { background: 'color-mix(in srgb, var(--text-primary) 8%, transparent)' };

/**
 * The room rail.
 *
 * `joined` was displayed nowhere and could not be changed — the communities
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
  const { data, isLoading } = useCommunities();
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

      {data?.map((c) => (
        <div key={c.id} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelect(c.slug)}
            className={cn(rowClass, 'min-w-0 flex-1')}
            style={active === c.slug ? activeStyle : undefined}
          >
            <span className="truncate font-medium text-[var(--text-primary)]">{c.name}</span>
            <span className="ml-auto shrink-0 text-[10px] tabular-nums text-[var(--text-muted)]">
              {c.memberCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggle(c.slug, c.joined, c.name)}
            disabled={membership.isPending}
            aria-label={c.joined ? `Leave ${c.name}` : `Join ${c.name}`}
            title={c.joined ? 'Joined — click to leave' : 'Join to post here'}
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

'use client';

import { useState } from 'react';
import { GraduationCap, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/app/ui/Chip';
import { useCommunity, useJoinCommunity, useUpdateCommunity } from '@/lib/huddle/communityHooks';
import { CommunitySettings } from './CommunitySettings';

const box = 'rounded-2xl border p-4 sm:p-5';
const boxStyle = { background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' };

/**
 * The selected community: name, who can join, and the owner's settings. For a
 * private or college community the caller has not joined, this is all they
 * see, with a way in.
 */
export function CommunityHeader({
  slug,
  inviteCode,
  onGone,
}: {
  slug: string;
  /** A code from an invite link, filled in for the visitor. */
  inviteCode?: string;
  onGone: () => void;
}) {
  const q = useCommunity(slug);
  const join = useJoinCommunity(slug);
  const restore = useUpdateCommunity(slug);
  const [code, setCode] = useState(inviteCode ?? '');

  if (q.isLoading) return <div className={`${box} h-24 animate-pulse`} style={boxStyle} />;
  if (!q.data) {
    return (
      <div className={box} style={boxStyle}>
        <p className="text-sm text-[var(--text-secondary)]">This community does not exist or is not open to you.</p>
      </div>
    );
  }
  const c = q.data;

  function doJoin(withCode?: string) {
    join.mutate(withCode, {
      onSuccess: () => toast.success(`Joined ${c.name}`),
      onError: (err) => toast.error(err.message),
    });
  }

  return (
    <div className={box} style={boxStyle}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">{c.name}</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{c.description}</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            {c.visibility === 'PRIVATE' && (
              <Chip>
                <Lock size={11} aria-hidden /> Private
              </Chip>
            )}
            {c.visibility === 'COLLEGE' && (
              <Chip>
                <GraduationCap size={11} aria-hidden /> {c.collegeName ?? 'College'} only
              </Chip>
            )}
            {c.archived && <Chip variant="ink">Archived</Chip>}
            <span className="text-xs text-[var(--text-muted)]">
              {c.memberCount} {c.memberCount === 1 ? 'member' : 'members'}
            </span>
          </p>
        </div>
        {c.canManage && !c.archived && <CommunitySettings community={c} onArchived={onGone} />}
        {c.archived && c.canManage && (
          <Button
            variant="outline"
            size="sm"
            disabled={restore.isPending}
            onClick={() => restore.mutate({ restore: true }, { onError: (err) => toast.error(err.message) })}
          >
            Restore
          </Button>
        )}
      </div>

      {!c.canRead && c.visibility === 'PRIVATE' && (
        <form
          className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4"
          style={{ borderColor: 'var(--scene-card-border)' }}
          onSubmit={(e) => {
            e.preventDefault();
            doJoin(code.trim());
          }}
        >
          <label htmlFor="invite-code" className="w-full text-sm text-[var(--text-secondary)]">
            Members only. Paste the invite code from the owner, or open their invite link.
          </label>
          <input
            id="invite-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Invite code"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-[var(--scene-card-border)] bg-transparent px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <Button type="submit" size="sm" disabled={!code.trim() || join.isPending}>
            {join.isPending ? 'Joining…' : 'Join'}
          </Button>
        </form>
      )}
      {!c.canRead && c.visibility === 'COLLEGE' && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--scene-card-border)' }}>
          <p className="flex-1 text-sm text-[var(--text-secondary)]">For verified members of {c.collegeName ?? 'this college'}.</p>
          <Button size="sm" disabled={join.isPending} onClick={() => doJoin()}>
            {join.isPending ? 'Joining…' : 'Join'}
          </Button>
        </div>
      )}
    </div>
  );
}

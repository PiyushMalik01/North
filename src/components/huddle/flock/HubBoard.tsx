'use client';

import { toast } from 'sonner';
import { Crown } from 'lucide-react';
import { useHubBoard, useMe, useSetSharing } from '@/lib/huddle/hooks';
import type { HubMemberDTO } from '@/lib/huddle/types';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Switch } from '@/components/ui/switch';
import { Avatar } from '../Avatar';

function MemberWeek({ m }: { m: HubMemberDTO }) {
  if (!m.shares) {
    return <p className="text-[12.5px] text-[var(--ink-3)]">Keeps progress private</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 min-[560px]:grid-cols-4">
      <Stat on="theme" value={m.xp} unit="xp" label="This week" />
      <Stat on="theme" value={m.streak} unit="days" label="Streak" />
      <Stat on="theme" value={m.lessons} label="Lessons" />
      <Stat on="theme" value={m.testsPassed} label="Tests passed" />
    </div>
  );
}

function MemberRow({ threadId, m, mine }: { threadId: string; m: HubMemberDTO; mine: boolean }) {
  const setSharing = useSetSharing(threadId);
  return (
    <li aria-label={m.name} className="grid gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <Avatar name={m.name} size={32} />
        <p className="min-w-0 truncate text-[14px] font-bold text-[var(--ink)]">
          {m.name}
          {mine && <span className="font-semibold text-[var(--ink-3)]"> (you)</span>}
        </p>
        {m.isOwner && (
          <Chip icon={Crown} title="Owns this hub">
            Owner
          </Chip>
        )}
        {m.shares && m.activeToday && (
          <Chip variant="solid" hue="mint">
            Active today
          </Chip>
        )}
      </div>
      <MemberWeek m={m} />
      {mine && (
        <label className="flex items-start gap-3 border-t border-[var(--line)] pt-3">
          <Switch
            checked={m.shares}
            disabled={setSharing.isPending}
            onCheckedChange={(share) =>
              setSharing.mutate(share, { onError: (err) => toast.error(err.message) })
            }
            className="mt-0.5"
          />
          <span className="min-w-0">
            <span className="block text-[13px] font-bold text-[var(--ink)]">
              Share my progress with this hub
            </span>
            <span className="block text-[12px] text-[var(--ink-2)]">
              Everyone here sees your XP, streak, lessons and passed tests for this week, and nothing else.
            </span>
          </span>
        </label>
      )}
    </li>
  );
}

/** The team line, then one row per member. */
export function HubBoard({ threadId }: { threadId: string }) {
  const { data, isLoading, isError } = useHubBoard(threadId);
  const meId = useMe().data?.id;

  if (isLoading) return <div className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)]" />;
  if (isError || !data) {
    return <p className="text-[13px] text-[var(--ink-2)]">The board could not load. Try again in a moment.</p>;
  }
  const { team, members } = data;
  return (
    <section className="grid gap-3.5" aria-label="Progress board">
      <Panel tone="gold" radius={24}>
        <div className="grid grid-cols-3 gap-4">
          <Stat value={team.xp} unit="xp" label="Team XP this week" />
          <Stat value={team.testsPassed} label="Tests passed" />
          <Stat value={`${team.sharing}/${team.total}`} label="Sharing" />
        </div>
      </Panel>
      <ul className="grid gap-3">
        {members.map((m) => (
          <MemberRow key={m.id} threadId={threadId} m={m} mine={m.id === meId} />
        ))}
      </ul>
    </section>
  );
}

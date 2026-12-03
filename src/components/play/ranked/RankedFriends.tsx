import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import type { RankedState } from '@/lib/play/ranked';

/** Friends' tiers this season. Tier only: no score or rating of anyone else is ever sent. */
export function RankedFriends({ friends }: { friends: RankedState['friends'] }) {
  return (
    <Panel tone="cream" className="mt-3.5">
      <PanelTitle className="text-[var(--ink)]">Friends&apos; tiers this season</PanelTitle>
      {friends.length === 0 ? (
        <p className="mt-2 text-[13px] leading-[1.5] text-[var(--ink-2)]">
          No tiers to show yet. A friend appears here after they finish a Ranked Set this season.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {friends.map((f) => (
            <li key={f.id} className="flex min-w-0 items-center gap-3">
              <BuiltAvatar value={f.avatar} size={36} label={`${f.name}'s avatar`} />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-[var(--ink)]">{f.name}</span>
              <span className="shrink-0 text-[13px] font-bold text-[var(--ink-2)]">{f.tier}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

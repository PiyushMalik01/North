'use client';

import { useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { Panel } from '@/components/app/ui/Panel';
import type { DuoView } from '@/lib/friends/duo';
import { ConfirmDialog, type Confirm } from './ConfirmDialog';
import { describe, useLoad, useWrite } from './api';
import { BTN_QUIET, BTN_SOLID, ErrorLine, LoadFailed, Skeleton } from './parts';

type Duos = ReturnType<typeof useLoad<{ duos: DuoView[] }>>;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-01" as "1 Dec", read from the key itself: it is already the IST day. */
const shortDate = (key: string) => {
  const [, m, d] = key.split('-').map(Number);
  return MONTHS[m - 1] ? `${d} ${MONTHS[m - 1]}` : key;
};

/** Plain facts about today, never a nudge. */
function today(d: DuoView): string {
  const name = d.friend.name;
  if (d.bothToday) return 'Both played today';
  if (d.meToday) return `You have played today. ${name} has not yet.`;
  if (d.friendToday) return `${name} has played today.`;
  return 'Neither of you has played today.';
}

function Active({ d, me, busy, onEnd }: { d: DuoView; me: unknown; busy: boolean; onEnd: () => void }) {
  return (
    <li className="flex flex-col gap-2 rounded-[18px] bg-[var(--panel-2)] p-3">
      <div className="flex items-center gap-3">
        <div className="flex shrink-0 -space-x-2">
          <BuiltAvatar value={me} size={36} label="You" />
          <BuiltAvatar value={d.friend.avatar} size={36} label="" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-[var(--ink)]">{d.friend.name}</p>
          <p className="flex items-center gap-1 text-[13px] font-bold tabular-nums text-[var(--ink)]">
            <Flame size={14} aria-hidden />
            {d.streak} {d.streak === 1 ? 'day' : 'days'}
          </p>
        </div>
      </div>
      <p className="text-[13px] text-[var(--ink-2)]">{today(d)}</p>
      {d.repairedDay && (
        <p className="text-[13px] text-[var(--ink-2)]">This streak was kept going by a repair on {shortDate(d.repairedDay)}.</p>
      )}
      {d.repairAvailable && (
        <p className="text-[13px] text-[var(--ink-2)]">A repair is available this week if a day is missed.</p>
      )}
      <button type="button" disabled={busy} onClick={onEnd} className={`${BTN_QUIET} self-start`} aria-label={`End the duo with ${d.friend.name}`}>
        End duo
      </button>
    </li>
  );
}

export default function DuosPanel({ duos, onChange, me }: { duos: Duos; onChange: () => void; me: unknown }) {
  const write = useWrite(onChange);
  const heading = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const { data, error, loading, reload } = duos;
  const list = data?.duos ?? [];
  const post = (d: DuoView) => write.run('join the duo', `/api/friends/${d.friend.id}/duo`, 'POST');
  const del = (d: DuoView, what: string) => write.run(what, `/api/friends/${d.friend.id}/duo`, 'DELETE');

  return (
    <Panel as="section" className="flex flex-col gap-3">
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Duo streaks</h3>
        <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
          A streak you keep with one friend. It grows each day you both play a card. Up to three at a time.
        </p>
      </div>
      {loading && <Skeleton rows={2} />}
      {error && !data && <LoadFailed text={describe(error, 'load your duo streaks')} onRetry={reload} />}
      {data && list.length === 0 && (
        <p className="text-[13px] text-[var(--ink-2)]">No duo streaks yet. Pick a friend in the friends panel and ask them to one.</p>
      )}
      {data && (
        <ul className="flex flex-col gap-2">
          {list.map((d) =>
            d.state === 'active' ? (
              <Active
                key={d.friend.id}
                d={d}
                me={me}
                busy={write.busy}
                onEnd={() =>
                  setConfirm({
                    title: `End the duo with ${d.friend.name}?`,
                    body: `The streak of ${d.streak} ${d.streak === 1 ? 'day' : 'days'} ends for both of you. You stay friends.`,
                    label: 'End duo',
                    run: () => del(d, 'end the duo'),
                  })
                }
              />
            ) : (
              <li key={d.friend.id} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-[18px] bg-[var(--panel-2)] px-3 py-2">
                <BuiltAvatar value={d.friend.avatar} size={32} label="" />
                <p className="min-w-0 flex-1 break-words text-[13px] text-[var(--ink)]">
                  <span className="font-semibold">{d.friend.name}</span>{' '}
                  {d.state === 'incoming' ? 'asked you to start a duo streak.' : 'has been asked to a duo streak.'}
                </p>
                <div className="flex w-full flex-wrap gap-2">
                {d.state === 'incoming' && (
                  <button type="button" disabled={write.busy} onClick={() => void post(d)} className={BTN_SOLID} aria-label={`Accept the duo with ${d.friend.name}`}>
                    Accept
                  </button>
                )}
                <button
                  type="button"
                  disabled={write.busy}
                  onClick={() => void del(d, d.state === 'incoming' ? 'decline the invite' : 'cancel the invite')}
                  className={BTN_QUIET}
                  aria-label={`${d.state === 'incoming' ? 'Decline' : 'Cancel'} the duo with ${d.friend.name}`}
                >
                  {d.state === 'incoming' ? 'Decline' : 'Cancel'}
                </button>
                </div>
              </li>
            )
          )}
        </ul>
      )}
      <ErrorLine text={write.error} />
      <ConfirmDialog confirm={confirm} busy={write.busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Panel>
  );
}

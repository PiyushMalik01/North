'use client';

import { useRef, useState } from 'react';
import { Panel } from '@/components/app/ui/Panel';
import { Eyebrow } from '@/components/app/ui/Page';
import type { FriendList } from '@/lib/friends/service';
import AddFriend from './AddFriend';
import { ConfirmDialog, type Confirm } from './ConfirmDialog';
import { describe, useLoad, useWrite } from './api';
import { BTN_QUIET, BTN_SOLID, ErrorLine, LoadFailed, Skeleton, Who } from './parts';

const SEE = 'Friends see each other on the friends board: your rank, score and streak.';

type Friends = ReturnType<typeof useLoad<FriendList>>;

export default function FriendsPanel({
  friends,
  onChange,
  duoWith,
  onDuo,
}: {
  friends: Friends;
  onChange: () => void;
  /** Friends who already have a duo or an invite with me. */
  duoWith: Set<string>;
  /** Ask a friend to a duo; the server's sentence when it refused, else null. */
  onDuo: (id: string) => Promise<string | null>;
}) {
  const write = useWrite(onChange);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [duoError, setDuoError] = useState<string | null>(null);
  const { data, error, loading, reload } = friends;

  const ask = (c: Confirm) => setConfirm(c);
  const heading = useRef<HTMLHeadingElement>(null);
  // Any new write clears an older duo message.
  const go: typeof write.run = (...a) => (setDuoError(null), write.run(...a));
  const run = (what: string, id: string) => go(what, `/api/friends/${id}`, 'DELETE');

  return (
    <Panel as="section" className="flex flex-col gap-4">
      <h3 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Friends</h3>
      {loading && <Skeleton />}
      {error && !data && <LoadFailed text={describe(error, 'load your friends')} onRetry={reload} />}
      {data && (
        <>
          {data.incoming.length > 0 && (
            <div>
              <Eyebrow>Requests</Eyebrow>
              <ul className="mt-1.5 flex flex-col gap-1">
                {data.incoming.map((p) => (
                  <li key={p.id} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1">
                    <Who person={p} size={32} />
                    <button
                      type="button"
                      disabled={write.busy}
                      className={BTN_SOLID}
                      aria-label={`Accept ${p.name}`}
                      onClick={() =>
                        ask({
                          title: `Accept ${p.name}?`,
                          body: SEE,
                          label: 'Accept',
                          run: () => go('accept the request', `/api/friends/${p.id}`, 'PATCH', { action: 'accept' }),
                        })
                      }
                    >
                      Accept
                    </button>
                    <button type="button" disabled={write.busy} className={BTN_QUIET} aria-label={`Decline ${p.name}`} onClick={() => void run('decline the request', p.id)}>
                      Decline
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <Eyebrow>Your friends</Eyebrow>
            {data.friends.length === 0 ? (
              <p className="mt-1.5 text-[13px] text-[var(--ink-2)]">No friends yet. Search below to ask someone.</p>
            ) : (
              <ul className="mt-1.5 flex flex-col gap-1">
                {data.friends.map((p) => (
                  <li key={p.id} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1">
                    <Who person={p} size={32} />
                    {!duoWith.has(p.id) && (
                      <button
                        type="button"
                        disabled={write.busy}
                        className={BTN_QUIET}
                        aria-label={`Invite ${p.name} to a duo streak`}
                        onClick={() => {
                          setDuoError(null);
                          void onDuo(p.id).then(setDuoError);
                        }}
                      >
                        Duo streak
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={write.busy}
                      className={BTN_QUIET}
                      aria-label={`Remove ${p.name}`}
                      onClick={() =>
                        ask({
                          title: `Remove ${p.name}?`,
                          body: 'You will no longer see each other on the friends board. Any duo streak with them ends too.',
                          label: 'Remove',
                          run: () => run('remove this friend', p.id),
                        })
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {data.outgoing.length > 0 && (
            <div>
              <Eyebrow>Waiting for an answer</Eyebrow>
              <ul className="mt-1.5 flex flex-col gap-1">
                {data.outgoing.map((p) => (
                  <li key={p.id} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1">
                    <Who person={p} size={32} />
                    <button type="button" disabled={write.busy} className={BTN_QUIET} aria-label={`Cancel request to ${p.name}`} onClick={() => void run('cancel the request', p.id)}>
                      Cancel
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <AddFriend
            friendIds={new Set(data.friends.map((p) => p.id))}
            outgoingIds={new Set(data.outgoing.map((p) => p.id))}
            incomingIds={new Set(data.incoming.map((p) => p.id))}
            busy={write.busy}
            onAdd={(id) => void go('send the request', '/api/friends', 'POST', { userId: id })}
          />
          <p className="text-[12px] text-[var(--ink-2)]">{SEE}</p>
          <ErrorLine text={write.error ?? duoError} />
        </>
      )}
      <ConfirmDialog confirm={confirm} busy={write.busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Panel>
  );
}

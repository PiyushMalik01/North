'use client';

import { useCallback, useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';
import type { DuoView } from '@/lib/friends/duo';
import type { FriendList } from '@/lib/friends/service';
import BoardsPanel from './BoardsPanel';
import DuosPanel from './DuosPanel';
import FriendsPanel from './FriendsPanel';
import { describe, perchRequest, useLoad } from './api';

/** perch: the boards, your friends and your duo streaks, all from the server. */
export default function PerchView() {
  const avatar = useMyAvatar(true);
  const friends = useLoad<FriendList>('/api/friends');
  const duos = useLoad<{ duos: DuoView[] }>('/api/friends/duos');
  const [boardKey, setBoardKey] = useState(0);
  const { reload: reloadFriends } = friends;
  const { reload: reloadDuos } = duos;

  // A friend or duo change can move the friends board, so all three lists reload.
  const changed = useCallback(() => {
    reloadFriends();
    reloadDuos();
    setBoardKey((k) => k + 1);
  }, [reloadFriends, reloadDuos]);

  const invite = async (id: string): Promise<string | null> => {
    try {
      await perchRequest(`/api/friends/${id}/duo`, { method: 'POST' });
      changed();
      return null;
    } catch (e) {
      changed();
      return describe(e, 'start a duo streak');
    }
  };

  return (
    <Page>
      <PageHeader
        zone="perch"
        lead="Compare with friends, or with people at your college and everyone else who chose to appear on those boards. Friends see each other's rank, score and streak."
      />
      <div className="mt-5 grid min-w-0 gap-3.5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <BoardsPanel refreshKey={boardKey} />
        <div className="flex min-w-0 flex-col gap-3.5">
          <DuosPanel duos={duos} onChange={changed} me={avatar} />
          <FriendsPanel
            friends={friends}
            onChange={changed}
            duoWith={new Set(duos.data?.duos.map((d) => d.friend.id))}
            onDuo={invite}
          />
        </div>
      </div>
    </Page>
  );
}

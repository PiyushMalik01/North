'use client';

import { useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { CommunityRail } from './CommunityRail';
import { NewPost } from './NewPost';
import { Feed } from './Feed';

/**
 * huddle - rooms.
 *
 * Sits on the shared page frame like everything else. It used to keep 7rem of
 * bottom padding for a floating nav pill that no longer exists, which left a
 * dead band under every feed.
 */
export function RoomsView() {
  const [community, setCommunity] = useState<string | undefined>(undefined);

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Rooms"
        lead="Ask, answer, and post what you are building. Rooms are public to everyone on North; chat is private."
      />
      <ZoneTabs />

      <div className="grid gap-5 md:grid-cols-[190px_1fr]">
        <aside className="max-h-72 overflow-y-auto md:max-h-none md:overflow-visible">
          <CommunityRail active={community} onSelect={setCommunity} />
        </aside>
        <div className="min-w-0">
          <NewPost active={community} />
          <div className="mt-4">
            <Feed community={community} />
          </div>
        </div>
      </div>
    </Page>
  );
}

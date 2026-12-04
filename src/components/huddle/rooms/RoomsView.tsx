'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { useCommunities } from '@/lib/huddle/hooks';
import { useCommunity } from '@/lib/huddle/communityHooks';
import { cn } from '@/lib/utils';
import { CommunityRail } from './CommunityRail';
import { NewPost } from './NewPost';
import { Feed } from './Feed';
import { CommunityHeader } from './CommunityHeader';

/**
 * huddle - rooms.
 *
 * Sits on the shared page frame like everything else. It used to keep 7rem of
 * bottom padding for a floating nav pill that no longer exists, which left a
 * dead band under every feed.
 */
export function RoomsView() {
  // An invite link is /huddle?community=<slug>&code=<code>: open that community with the code filled in.
  const params = useSearchParams();
  const [community, setCommunity] = useState<string | undefined>(() => params.get('community') ?? undefined);
  const inviteCode = params.get('code') ?? undefined;
  // Below md the rail is folded away so the feed is the first thing on screen.
  const [railOpen, setRailOpen] = useState(false);
  const { data: communities } = useCommunities();
  const detail = useCommunity(community);
  // A members-only community the caller has not joined shows only its header.
  const locked = !!community && (detail.isError || detail.data?.canRead === false);
  const selected = community ? (communities?.find((c) => c.slug === community)?.name ?? community) : 'All';

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Rooms"
        lead="Ask, answer, and post what you are building. Most rooms are open to everyone on North; private and college rooms are for their members. Chat is private."
      />
      <ZoneTabs />

      <div className="grid gap-5 md:grid-cols-[190px_1fr]">
        <aside>
          <button
            type="button"
            onClick={() => setRailOpen((o) => !o)}
            aria-expanded={railOpen}
            aria-controls="rooms-rail"
            className="mb-2 flex w-full items-center gap-2 rounded-lg border border-[var(--scene-card-border)] px-3 py-2 text-left text-sm md:hidden"
          >
            <span className="text-[var(--text-muted)]">Communities</span>
            <span className="min-w-0 flex-1 truncate font-medium text-[var(--text-primary)]">{selected}</span>
            <ChevronDown size={14} className={cn('shrink-0 transition-transform', railOpen && 'rotate-180')} />
          </button>
          <div
            id="rooms-rail"
            className={cn('max-h-72 overflow-y-auto md:block md:max-h-none md:overflow-visible', !railOpen && 'hidden')}
          >
            <CommunityRail
              active={community}
              onSelect={(slug) => {
                setCommunity(slug);
                setRailOpen(false);
              }}
            />
          </div>
        </aside>
        <div className="min-w-0">
          {community && (
            <div className="mb-4">
              <CommunityHeader key={community} slug={community} inviteCode={inviteCode} onGone={() => setCommunity(undefined)} />
            </div>
          )}
          {!locked && (
            <>
              <NewPost active={community} />
              <div className="mt-4">
                <Feed community={community} />
              </div>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

'use client';

import { Newspaper } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { useNewsletter } from '@/lib/newsletter/useNewsletter';
import { FollowList } from './FollowList';
import { IssueCard } from './IssueCard';

/** /ping/newsletter: per-skill newsletters the learner follows. */
export default function NewsletterView() {
  const { data, isPending, isError, refetch } = useNewsletter();
  const header = (
    <>
      <PageHeader
        zone="ping"
        title="Your newsletter"
        lead="Short, curated reading for the skills you follow: a few links worth your time and why. Each issue also lands in your email."
      />
      <ZoneTabs />
    </>
  );

  if (isPending || isError || !data) {
    return (
      <Page>
        {header}
        {isError ? (
          <EmptyState
            icon={Newspaper}
            hue="purple"
            title="The newsletter did not load"
            body="Nothing is lost. Try again in a moment."
            action={{ label: 'Try again', onClick: () => void refetch() }}
          />
        ) : (
          <div className="h-64 animate-pulse rounded-[24px] bg-[var(--panel-2)]" aria-busy="true" />
        )}
      </Page>
    );
  }

  return (
    <Page rail={<FollowList skills={data.skills} />}>
      {header}
      {data.issues.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          hue="purple"
          title={
            data.skills.some((s) => s.subscribed) ? 'No issues yet' : 'Follow a skill to start'
          }
          body={
            data.skills.some((s) => s.subscribed)
              ? 'The next issue for a skill you follow will appear here and in your email.'
              : 'Pick the skills you are learning. Each one sends a short reading list when the team publishes one.'
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {data.issues.map((i) => (
            <IssueCard key={i.id} issue={i} />
          ))}
        </div>
      )}
    </Page>
  );
}

'use client';

import { useCallback, useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { describe, useLoad } from '@/components/perch/api';
import { LoadFailed, Skeleton } from '@/components/perch/parts';
import ApplicationsPanel from './ApplicationsPanel';
import ContentLink from '@/components/college-content/ContentLink';
import AnalyticsLink from '@/components/college-analytics/AnalyticsLink';
import LibraryLink from '@/components/college-library/LibraryLink';
import BroadcastsPanel from './BroadcastsPanel';
import FindCollege from './FindCollege';
import MemberCard from './MemberCard';
import MembersPanel from './MembersPanel';
import MentorBoard from './MentorBoard';
import RequestCollege from './RequestCollege';
import TeachApply from './TeachApply';
import type { MyCollege } from './shared';

/** The college hub: what you see depends on whether you belong, are waiting, or run the place. */
export default function CollegeView() {
  const me = useLoad<MyCollege>('/api/colleges/me');
  const [notice, setNotice] = useState<string | null>(null);
  const [adminKey, setAdminKey] = useState(0);
  const [left, setLeft] = useState(false);
  const { reload } = me;
  const changed = useCallback(() => {
    setNotice(null);
    reload();
  }, [reload]);
  const joined = (name: string, status: string) => {
    setNotice(
      status === 'ACTIVE'
        ? `You joined ${name} and are verified, because your Google sign-in matches the college email.`
        : `You asked to join ${name}. A college admin has to approve you.`
    );
  };

  const { member, application } = me.data ?? { member: null, application: null };
  const isAdmin = member?.status === 'ACTIVE' && member.role === 'COLLEGE_ADMIN';
  const canApply = member?.status === 'ACTIVE' && member.role !== 'TEACHER' && !isAdmin;

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Your college"
        lead="Join your college to ask doubts, answer them and climb its mentor board."
      />
      {me.loading && <Skeleton />}
      {me.error && !me.data && <LoadFailed text={describe(me.error, 'load your college')} onRetry={me.reload} />}
      {me.data && (
        <div className="grid min-w-0 gap-3.5 lg:grid-cols-2">
          {!member && (
            <>
              <FindCollege onJoined={joined} onSettled={reload} focusHeading={left} />
              <div className="flex min-w-0 flex-col gap-3.5">
                <RequestCollege />
                <TeachApply collegeId={null} application={application} onChange={changed} />
              </div>
            </>
          )}
          {member && (
            <div className="flex min-w-0 flex-col gap-3.5">
              <MemberCard member={member} notice={notice} onChange={changed} onLeft={() => setLeft(true)} />
              {member.status === 'ACTIVE' && <LibraryLink />}
              {member.status === 'ACTIVE' && <AnalyticsLink staff={member.role === 'TEACHER' || isAdmin} />}
              {member.status === 'ACTIVE' && <MentorBoard slug={member.college.slug} />}
              {member.status === 'ACTIVE' && <BroadcastsPanel slug={member.college.slug} role={member.role} />}
              {member.status === 'ACTIVE' && (member.role === 'TEACHER' || isAdmin) && <ContentLink />}
              {canApply && <TeachApply collegeId={member.college.id} application={application} onChange={changed} />}
            </div>
          )}
          {isAdmin && member && (
            <div className="flex min-w-0 flex-col gap-3.5">
              <MembersPanel slug={member.college.slug} refreshKey={adminKey} />
              <ApplicationsPanel collegeId={member.college.id} onDecided={() => setAdminKey((k) => k + 1)} />
            </div>
          )}
        </div>
      )}
    </Page>
  );
}

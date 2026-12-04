'use client';

import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ROUTES } from '@/constants';
import { useLoad } from '@/components/perch/api';
import type { SkillTreeDTO } from '@/lib/skills/types';
import { useSubjects } from '@/lib/subjects/client';
import { FOLLOW_CAP, atCap, splitSubjects } from '@/lib/subjects/logic';
import { SubjectPanel } from './SubjectPanel';

/** /chart: the subjects a learner follows, with their topics, past papers and mocks. */
export default function SubjectsView() {
  const { refreshing, subjects, followed, loading, error, reload, problem, setFollow, dismiss } = useSubjects();

  const trees = useLoad<{ trees: SkillTreeDTO[] }>('/api/skills/trees?kind=subject');
  const topics = { trees: trees.data?.trees ?? null, failed: !!trees.error, reload: trees.reload };

  const header = (
    <>
      <PageHeader
        zone="chart"
        title="Your subjects"
        lead="Follow the subjects you are studying. Their past papers, mock exams and sprint show up here."
      />
      <ZoneTabs />
    </>
  );

  if (!subjects) {
    return (
      <Page>
        {header}
        {error ? (
          <EmptyState icon={BookOpen} title="Your subjects did not load" body="Nothing is lost. Try again in a moment." action={{ label: 'Try again', onClick: reload }} />
        ) : (
          <div className="h-64 animate-pulse rounded-[24px] bg-[var(--panel-2)]" aria-busy={loading} />
        )}
      </Page>
    );
  }

  if (subjects.length === 0) {
    return (
      <Page>
        {header}
        <EmptyState icon={BookOpen} title="Subjects are being added" body="There are no subjects to follow yet. Check back soon." />
      </Page>
    );
  }

  const { mine, others } = splitSubjects(subjects, followed);
  const blocked = refreshing ? 'Updating your subjects...' : atCap(followed.length) ? `You follow ${FOLLOW_CAP} subjects, the most allowed. Unfollow one to follow another.` : null;
  const list = (items: typeof subjects, isFollowed: boolean) => (
    <ul aria-busy={refreshing} className="grid gap-3.5 sm:grid-cols-2">
      {items.map((s) => (
        <SubjectPanel key={s.slug} subject={s} followed={isFollowed} blocked={blocked} onFollow={setFollow} topics={topics} />
      ))}
    </ul>
  );

  return (
    <Page>
      {header}
      {problem && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[18px] bg-[var(--panel-2)] p-3 text-[13px] text-[var(--ink)]" role="alert">
          <span className="min-w-0 flex-1">{problem.message}</span>
          {problem.signIn && <Link href={ROUTES.LOGIN} className="min-h-11 content-center font-bold underline">Sign in</Link>}
          <button type="button" onClick={dismiss} className="min-h-11 px-2 font-bold underline">Dismiss</button>
        </div>
      )}
      <Section title="Your subjects">
        {mine.length > 0 ? (
          list(mine, true)
        ) : (
          <EmptyState icon={BookOpen} size="inline" title="You are not following any subject yet" body="Follow a subject below and its past papers, mock exams and sprint show up here." />
        )}
      </Section>
      {others.length > 0 && (
        <Section title="All subjects" hint="Follow up to 12 subjects.">
          {list(others, false)}
        </Section>
      )}
    </Page>
  );
}

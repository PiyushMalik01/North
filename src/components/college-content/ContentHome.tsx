'use client';

import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { PapersTable } from '@/components/admin/papers/PapersTable';
import { useMemo } from 'react';
import type { StaffCollege } from '@/lib/college-content/logic';
import { collegePapersConfig } from './papersConfig';
import { StaffGate } from './StaffGate';
import { SubjectList } from './SubjectList';

function Home({ college, onStatus }: { college: StaffCollege; onStatus: (status: number) => void }) {
  const config = useMemo(() => collegePapersConfig(college, onStatus), [college, onStatus]);
  return (
    <Page>
      <PageHeader zone="huddle" title="College content" lead="Your college's own subjects and past exam papers." actions={<Chip>{college.name}</Chip>} />
      <Section title="Subjects" hint="Published subjects are visible to verified members of your college only.">
        <SubjectList collegeSlug={college.slug} onStatus={onStatus} />
      </Section>
      <section aria-label="Past papers" className="mt-7">
        <Panel><PapersTable config={config} /></Panel>
      </section>
    </Page>
  );
}

/** The staff home for a college's subjects and past papers. */
export function ContentHome() {
  return <StaffGate>{(c) => <Home {...c} />}</StaffGate>;
}

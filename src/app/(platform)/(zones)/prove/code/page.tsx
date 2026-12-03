import Link from 'next/link';
import { ChevronRight, Code2, Lock, Sparkles } from 'lucide-react';

import { listChallengesPublic } from '@/lib/grader';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL } from '@/components/app/ui/palette';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Coding challenges - North',
  description: 'Write a solution, submit it, and have it graded against a hidden test suite.',
};

export default function CodeChallengesPage() {
  const challenges = listChallengesPublic();

  return (
    <Page>
      <PageHeader
        zone="prove"
        title="Coding challenges"
        lead="Write a solution and submit it. Your code runs in an isolated sandbox on the server against a hidden test suite, so a pass is evidence rather than a self-report."
      />

      {challenges.length === 0 ? (
        <EmptyState
          icon={Code2}
          hue="blue"
          title="No challenges yet"
          body="There is nothing in the test bank to attempt right now."
        />
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {challenges.map((c) => (
            <Link
              key={c.id}
              href={`/prove/code/${c.id}`}
              className="group rounded-[24px] p-5 transition-transform hover:-translate-y-0.5"
              style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]"
                  style={{ background: PASTEL.blue.wash, color: INK }}
                >
                  <Code2 size={17} strokeWidth={2.1} />
                </span>
                <span className="text-[15px] font-bold text-[var(--ink)]">{c.title}</span>
                <ChevronRight
                  size={16}
                  strokeWidth={2.4}
                  className="ml-auto shrink-0 text-[var(--ink-3)] transition-transform group-hover:translate-x-0.5"
                />
              </div>

              <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-[1.55] text-[var(--ink-2)]">
                {c.prompt}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Chip icon={Sparkles} hue="gold">
                  {c.xp} xp
                </Chip>
                <Chip icon={Lock}>
                  {c.hiddenTestCount} hidden test{c.hiddenTestCount === 1 ? '' : 's'}
                </Chip>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

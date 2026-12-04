import Link from 'next/link';
import { ROUTES } from '@/constants';
import { Chip } from '@/components/app/ui/Chip';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { whenText } from '@/lib/assessments/sitting';
import type { SprintInfo } from '@/lib/assessments/types';
import { StartControl } from './StartControl';

/** "Kal exam hai": a 25 minute sprint over the topics past papers ask most. */
export function SprintCard({ sprint, onConflict }: { sprint: SprintInfo; onConflict: () => void }) {
  return (
    <Panel className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <PanelTitle>Kal exam hai</PanelTitle>
        <Chip variant="solid" hue="gold">
          {sprint.minutes} min, {sprint.questions} questions
        </Chip>
      </div>
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        A short sitting on a spread of this subject&apos;s topics. It pays no XP: afterwards you get a sheet of what you
        got wrong, by topic.
      </p>

      {sprint.topics.length > 0 && (
        <div className="space-y-2">
          <p className="text-[12px] font-bold text-[var(--ink)]">Topics this sprint draws from</p>
          <ul className="flex flex-wrap gap-1.5">
            {sprint.topics.map((t) => (
              <li key={t.skillId}>
                <Chip className="max-w-full whitespace-normal break-words">
                  {t.name}
                  {t.count > 0 && <span className="tabular-nums"> ({t.count} in past papers)</span>}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sprint.last && (
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          Last sprint: {sprint.last.score} of {sprint.last.maxScore} on {whenText(sprint.last.at, false)}.{' '}
          <Link
            href={`${ROUTES.CHART_SPRINT_MISSES}/${encodeURIComponent(sprint.last.attemptId)}`}
            className="font-bold text-[var(--ink)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
          >
            See what you missed
          </Link>
        </p>
      )}

      {sprint.canStart || sprint.attemptId ? (
        <StartControl
          attemptId={sprint.attemptId}
          url="/api/sprint"
          body={{ treeSlug: sprint.tree }}
          label="Start the sprint"
          name="the exam-eve sprint"
          onConflict={onConflict}
        />
      ) : (
        <p className="text-[13px] font-semibold leading-[1.5] text-[var(--ink)]">
          {sprint.reason ?? 'The sprint cannot start yet.'}
        </p>
      )}
    </Panel>
  );
}

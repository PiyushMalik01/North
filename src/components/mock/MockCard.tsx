import { Chip } from '@/components/app/ui/Chip';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import type { MockEntry } from '@/lib/assessments/types';
import { StartControl } from './StartControl';

/** One mock on offer: its facts, the best result, and Start or Resume, or the server's reason it cannot start. */
export function MockCard({ mock, onConflict }: { mock: MockEntry; onConflict: () => void }) {
  const body = mock.scope === 'skill' ? { skillId: mock.skillId } : { treeSlug: mock.slug };
  return (
    <Panel as="li" className="space-y-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <PanelTitle className="min-w-0 break-words">{mock.title}</PanelTitle>
        <Chip>{mock.scope === 'tree' ? 'Whole subject' : 'One skill'}</Chip>
      </div>
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        {mock.questionCount} questions{mock.coding ? ' and a coding task' : ''}, {mock.minutes} minutes on one clock.{' '}
        {mock.best !== null ? `Your best is ${Math.round(mock.best)}%.` : 'You have not finished this one yet.'}
      </p>
      {mock.canStart || mock.attemptId ? (
        <StartControl
          attemptId={mock.attemptId}
          url="/api/mocks"
          body={body}
          label="Start"
          name={mock.title}
          onConflict={onConflict}
        />
      ) : (
        <p className="text-[13px] font-semibold leading-[1.5] text-[var(--ink)]">
          {mock.reason ?? 'This mock cannot start yet.'}
        </p>
      )}
    </Panel>
  );
}

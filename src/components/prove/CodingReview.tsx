import type { AttemptSectionDTO } from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { asGrade, CodeResult } from './CodeResult';

/** The graded coding section: its tests, then the learner's own code. */
export function CodingReview({ sections }: { sections: AttemptSectionDTO[] }) {
  const coding = sections.find((s) => s.kind === 'CODING')?.coding;
  if (!coding || coding.passedCount === undefined || coding.total === undefined || !coding.results) {
    return null;
  }
  const verdict = {
    passedCount: coding.passedCount,
    total: coding.total,
    results: coding.results,
    compileError: coding.compileError,
  };
  return (
    <Panel className="space-y-3 p-5">
      <PanelTitle>Your code</PanelTitle>
      <CodeResult r={asGrade(verdict)} />
      {coding.source && (
        <pre
          tabIndex={0}
          className="max-h-80 overflow-auto whitespace-pre rounded-lg bg-[var(--panel-2)] p-3 font-mono text-[12px] leading-[1.55] text-[var(--ink)]"
        >
          {coding.source}
        </pre>
      )}
    </Panel>
  );
}

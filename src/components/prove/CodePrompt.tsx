import { Lock } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import type { PublicChallenge } from '@/lib/grader';

/** The challenge as a learner reads it: the task, then the sample tests it will be run against. */
export function CodePrompt({ challenge }: { challenge: PublicChallenge }) {
  return (
    <Panel className="space-y-3 p-5">
      <PanelTitle>{challenge.title}</PanelTitle>
      <p className="whitespace-pre-line break-words text-[13.5px] leading-[1.65] text-[var(--ink-2)]">
        {challenge.prompt}
      </p>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-2)]">
        Sample tests
      </p>
      <div className="space-y-1.5">
        {challenge.sampleTests.map((t) => (
          <div
            key={t.name}
            className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 font-mono text-[12px] text-[var(--ink)]"
          >
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.1em] text-[var(--ink-2)]">Input</p>
              <pre className="whitespace-pre-wrap break-words">{t.stdin || ' '}</pre>
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.1em] text-[var(--ink-2)]">Output</p>
              <pre className="whitespace-pre-wrap break-words font-semibold">{t.expected || ' '}</pre>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-[var(--ink-2)]">
        <Lock size={11} className="mb-0.5 mr-1 inline" aria-hidden />
        {challenge.hiddenTestCount} hidden test{challenge.hiddenTestCount === 1 ? '' : 's'} run when
        you submit.
      </p>
    </Panel>
  );
}

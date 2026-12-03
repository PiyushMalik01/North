import { Lock, Sparkles } from 'lucide-react';

import { PASTEL } from '@/components/app/ui/palette';
import type { PublicChallenge } from '@/lib/grader';

/** The prompt and sample tests of a coding challenge. */
export function CodePrompt({ challenge }: { challenge: PublicChallenge }) {
  return (
  <div className="lg:w-[38%] lg:min-w-[320px]">
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">
        Prove / Coding challenge
      </p>
      <h1 className="mt-1 text-[22px] font-bold text-[var(--ink)]">{challenge.title}</h1>
      <p className="mt-3 whitespace-pre-line text-[13.5px] leading-[1.65] text-[var(--ink-2)]">
        {challenge.prompt}
      </p>
      <div className="mt-4 flex items-center gap-2 text-[12px] text-[var(--ink-2)]">
        <Sparkles size={14} style={{ color: PASTEL.gold.deco }} />
        <span>{challenge.xp} XP on a full pass</span>
      </div>

      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-2)]">
        Sample tests
      </p>
      <div className="mt-2 space-y-1.5">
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
        <div className="pt-1 text-[12px] text-[var(--ink-2)]">
          <Lock size={11} className="mb-0.5 mr-1 inline" />
          {challenge.hiddenTestCount} hidden test
          {challenge.hiddenTestCount === 1 ? '' : 's'} run on the server.
        </div>
      </div>
    </div>
  </div>
  );
}

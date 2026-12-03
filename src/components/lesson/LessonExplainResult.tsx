import type { ExplainResultDTO } from '@/lib/lessons/practice';

export const EXPLAIN_BUTTON =
  'rounded-md border border-[var(--border-hover)] px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const LABEL = 'text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]';

type Verdict = { gotIt: boolean; xp: number };

/**
 * What the learner sees after the model answer is revealed: North's mark when
 * an AI marked the sentence, the model answer, and then either the verdict or
 * the self-check buttons. Without `ai` it is the plain compare-yourself flow.
 */
export function LessonExplainResult({
  modelAnswer,
  ai,
  verdict,
  busy,
  onSelfCheck,
}: {
  modelAnswer: string;
  ai: ExplainResultDTO['ai'] | null;
  verdict: Verdict | null;
  busy: boolean;
  onSelfCheck: (gotIt: boolean) => void;
}) {
  return (
    <div role="status" className="mt-4 space-y-3">
      {ai && (
        <div>
          <p className={LABEL}>North&apos;s mark: {ai.score}/100</p>
          <p className="mt-1 break-words text-sm text-[var(--text-secondary)]">{ai.feedback}</p>
          {ai.passed && verdict && verdict.xp > 0 && (
            <p className="mt-1 text-xs text-[var(--accent)]">+{verdict.xp} XP</p>
          )}
        </div>
      )}
      <div>
        <p className={LABEL}>Model answer</p>
        <p className="mt-1 break-words text-sm text-[var(--text-primary)]">{modelAnswer}</p>
      </div>
      {verdict && !ai?.passed ? (
        <p className="text-sm text-[var(--text-secondary)]">
          {verdict.gotIt ? 'Nice.' : 'Read it once more, then try again later.'}
          {verdict.xp > 0 && <span className="ml-2 text-xs text-[var(--accent)]">+{verdict.xp} XP</span>}
        </p>
      ) : !verdict ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--text-secondary)]">Did you get it?</span>
          <button type="button" aria-disabled={busy} onClick={() => onSelfCheck(true)} className={EXPLAIN_BUTTON}>
            I got it
          </button>
          <button type="button" aria-disabled={busy} onClick={() => onSelfCheck(false)} className={EXPLAIN_BUTTON}>
            Not yet
          </button>
        </div>
      ) : null}
    </div>
  );
}

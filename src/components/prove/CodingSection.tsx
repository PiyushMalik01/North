'use client';

import { useState } from 'react';
import { Loader2, Play } from 'lucide-react';
import { toast } from 'sonner';
import { CodeEditor } from '@/components/shared/CodeEditor';
import { Panel } from '@/components/app/ui/Panel';
import { Pills } from '@/components/app/ui/Pills';
import { LANGUAGES, LANGUAGE_IDS, type Language } from '@/lib/grader/languages';
import {
  runAssessmentCode,
  submitAssessmentCode,
  type FailKind,
  type Outcome,
} from '@/lib/platform/sync';
import type { AttemptDTO, CodeVerdict, OpenedSection } from '@/lib/assessments/types';
import { CodePrompt } from './CodePrompt';
import { asGrade, CodeResult } from './CodeResult';
import { PrimaryButton } from './PrimaryButton';
import { answersKey, clearStoredAnswers, useStoredState } from './useStoredState';

const NO_PASTE = 'Pasting is switched off in a test. Type your code here.';

interface CodingSectionProps {
  attemptId: string;
  section: OpenedSection;
  onSettle: (attempt: AttemptDTO, message: string) => void;
  onRecover: (attemptId: string, kind: FailKind) => Promise<void>;
  /** The attempt ran out of time: show the same panel the other sections do. */
  onExpired: () => void;
}

/** What survives a refresh: the language in use and what was typed in each. */
interface Draft {
  language: Language;
  edits: Partial<Record<Language, string>>;
}

const isDraft = (v: unknown): v is Draft =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as Draft).language === 'string' &&
  typeof (v as Draft).edits === 'object' &&
  (v as Draft).edits !== null;

/** What to tell the learner for a failed run or submit. The typed code is never touched. */
export function codingFault(status: number): string {
  if (status === 429) return 'You are going a bit fast. Wait a minute, then try again.';
  if (status === 503) {
    return 'The code runner is unavailable right now. Your code is kept: try again in a moment.';
  }
  if (status === 0) return 'Could not reach the server. Check your connection: your code is kept.';
  return 'That did not go through. Your code is kept: try again.';
}

export function CodingSection({ attemptId, section, onSettle, onRecover, onExpired }: CodingSectionProps) {
  const challenge = section.challenge;
  const offered = LANGUAGE_IDS.filter((l) => challenge?.starters[l] !== undefined);
  const [draft, setDraft] = useStoredState<Draft>(
    answersKey(attemptId, 'CODING'),
    { language: offered[0], edits: {} },
    isDraft
  );
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [verdict, setVerdict] = useState<CodeVerdict | null>(null);
  const [fault, setFault] = useState<string | null>(null);

  if (!challenge || offered.length === 0) {
    return (
      <Panel className="p-5 text-[13px] font-semibold text-[var(--ink)]">
        This coding challenge could not be loaded.
      </Panel>
    );
  }
  // A stored language the challenge no longer offers falls back to its first.
  const language = offered.includes(draft.language) ? draft.language : offered[0];
  const source = draft.edits[language] ?? challenge.starters[language] ?? '';

  const fail = async (out: Extract<Outcome<unknown>, { ok: false }>) => {
    // Timed out: the code can no longer be sent, so offer a new attempt.
    if (out.kind === 'expired') return onExpired();
    setFault(codingFault(out.status));
    // The attempt moved on without this screen (a second submit, a lost session): ask where it is.
    // 429, 503 and a lost connection keep the code and the screen, and say why.
    if (out.kind === 'conflict' || out.kind === 'unauthorized') await onRecover(attemptId, out.kind);
  };

  const run = async () => {
    setBusy('run');
    setFault(null);
    const out = await runAssessmentCode(attemptId, language, source);
    if (out.ok) setVerdict(out.value);
    else await fail(out);
    setBusy(null);
  };

  const submit = async () => {
    setBusy('submit');
    setConfirming(false);
    setFault(null);
    const out = await submitAssessmentCode(attemptId, language, source);
    if (out.ok) {
      clearStoredAnswers(attemptId, 'CODING');
      onSettle(out.value, 'Coding challenge submitted');
      return;
    }
    await fail(out);
    setBusy(null);
  };

  return (
    <div className="space-y-4">
      <CodePrompt challenge={challenge} />
      <Panel className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Pills
            size="sm"
            layoutId="test-code-language"
            ariaLabel="Language"
            value={language}
            onChange={
              busy
                ? undefined
                : (l) => {
                    setDraft({ ...draft, language: l as Language });
                    setVerdict(null);
                  }
            }
            options={offered.map((l) => ({ value: l, label: LANGUAGES[l].label }))}
          />
          <span className="font-mono text-[12px] text-[var(--ink-2)]">{LANGUAGES[language].file}</span>
        </div>
        <CodeEditor
          height="340px"
          label="Solution"
          language={LANGUAGES[language].monaco}
          path={`test/${LANGUAGES[language].file}`}
          value={source}
          blockPaste
          onPasteAttempt={() => toast.message(NO_PASTE)}
          onChange={(v) => setDraft({ ...draft, language, edits: { ...draft.edits, [language]: v } })}
        />
        <p className="text-[12px] leading-[1.5] text-[var(--ink-2)]">
          Your code is kept if you refresh this page. Pasting into the editor is turned off.
        </p>
      </Panel>

      {fault && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--line-2)] bg-[var(--panel)] px-4 py-3 text-[13px] font-semibold text-[var(--ink)]"
        >
          {fault}
        </p>
      )}
      {verdict && <CodeResult r={asGrade(verdict)} />}

      {confirming ? (
        <Panel tone="gold" className="space-y-3 p-4">
          <p role="alert" className="text-[13px] font-bold text-[var(--ink)]">
            Submit this code for good? You cannot change it afterwards.
          </p>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={() => void submit()}>Yes, submit</PrimaryButton>
            <PrimaryButton quiet onClick={() => setConfirming(false)}>
              Keep working
            </PrimaryButton>
          </div>
        </Panel>
      ) : (
        <div className="flex flex-wrap gap-2">
          <PrimaryButton quiet onClick={() => void run()} disabled={busy !== null}>
            {busy === 'run' ? (
              <Loader2 size={14} className="mr-1.5 inline animate-spin" />
            ) : (
              <Play size={13} className="mr-1.5 inline" />
            )}
            {busy === 'run' ? 'Running' : 'Run samples'}
          </PrimaryButton>
          <PrimaryButton onClick={() => setConfirming(true)} disabled={busy !== null}>
            {busy === 'submit' ? 'Submitting' : 'Submit'}
          </PrimaryButton>
        </div>
      )}
    </div>
  );
}

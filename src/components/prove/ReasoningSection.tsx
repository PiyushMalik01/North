'use client';

import { useId, useState } from 'react';
import { toast } from 'sonner';
import { refusePaste } from '@/components/shared/pastePolicy';
import type { OpenedSection } from '@/lib/assessments/types';
import { Panel } from '@/components/app/ui/Panel';
import { cn } from '@/lib/utils';
import { PrimaryButton } from './PrimaryButton';
import { answersKey, useStoredState } from './useStoredState';

/** The same limits the server enforces. */
const MIN = 200;
const MAX = 4000;

const OWN_WORDS = 'Please type this in your own words. Pasting and dropping text are turned off here.';

interface ReasoningSectionProps {
  attemptId: string;
  section: OpenedSection;
  /** Whether this attempt has a coding section, which changes how much this part counts. */
  hasCoding: boolean;
  onSubmit: (text: string) => Promise<boolean>;
}

export function ReasoningSection({ attemptId, section, hasCoding, onSubmit }: ReasoningSectionProps) {
  const [text, setText] = useStoredState<string>(
    answersKey(attemptId, 'REASONING'),
    '',
    (v): v is string => typeof v === 'string'
  );
  const [busy, setBusy] = useState(false);
  const id = useId();

  const length = text.trim().length;
  const tooShort = length < MIN;
  const tooLong = length > MAX;

  const send = async () => {
    setBusy(true);
    if (!(await onSubmit(text.trim()))) setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Panel className="space-y-4 p-5">
        <label htmlFor={id} className="block break-words text-[15px] font-bold leading-[1.45] text-[var(--ink)]">
          {section.questions[0]?.prompt}
        </label>
        <p className="text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
          Explain it the way you would to a classmate. This part counts for {hasCoding ? 'the largest part' : 'half'} of your score, so
          use your own words: pasting into this box is turned off.
        </p>
        <textarea
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => refusePaste(e, () => toast.message(OWN_WORDS))}
          onDrop={(e) => refusePaste(e, () => toast.message(OWN_WORDS))}
          disabled={busy}
          rows={10}
          aria-describedby={`${id}-count`}
          className={cn(
            'block w-full resize-y rounded-[14px] border bg-[var(--panel)] p-3.5 text-[14px] leading-[1.6] text-[var(--ink)]',
            'placeholder:text-[var(--ink-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]',
            tooLong ? 'border-[var(--ink)]' : 'border-[var(--line-2)]'
          )}
          placeholder="Start typing your explanation"
        />
        <p id={`${id}-count`} className="text-[12px] font-semibold tabular-nums text-[var(--ink-2)]">
          {length} / {MAX} characters
          {tooShort && ` · at least ${MIN - length} more to go`}
          {tooLong && ` · ${length - MAX} over the limit`}
        </p>
      </Panel>

      <PrimaryButton onClick={() => void send()} disabled={busy || tooShort || tooLong}>
        {busy ? 'Submitting' : 'Submit explanation'}
      </PrimaryButton>
    </div>
  );
}
